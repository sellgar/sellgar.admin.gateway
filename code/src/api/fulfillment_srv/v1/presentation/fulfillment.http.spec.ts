import 'reflect-metadata';

import { randomUUID } from 'node:crypto';

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { of } from 'rxjs';
import request from 'supertest';

import { SessionService } from '@/api/identity_srv/api/session/service/session.service';
import { AuthSessionContextService } from '@/api/identity_srv/helpers/session-auth/context/auth-session-context.service';
import { AuthCookieService } from '@/api/identity_srv/helpers/session-auth/cookie/auth-cookie.service';
import { SessionAuthGuard } from '@/api/identity_srv/helpers/session-auth/guards/session-auth.guard';
import { AllExceptionsFilter } from '@/common/exceptions/all-exception.filter';

import { ApiFulfillmentV1Module } from '../api.module';
import { FULFILLMENT_COMMAND_SERVICE } from '../data/fulfillment-service.constants';

describe('Admin Fulfillment HTTP boundary', () => {
  let app: INestApplication;
  const send = jest.fn();
  const actorUuid = randomUUID(),
    shopUuid = randomUUID(),
    uuid = randomUUID();
  const now = new Date().toISOString(),
    version = '9007199254740993';
  const point = {
    uuid,
    name: 'ПВЗ',
    address: 'Собственный адрес',
    instructions: null,
    enabled: true,
    version,
    createdAt: now,
    updatedAt: now,
  };
  const method = {
    code: 'pickup',
    name: 'Самовывоз',
    enabled: true,
    version,
    createdAt: now,
    updatedAt: now,
  };
  const option = { uuid, shopUuid, methodCode: method.code, enabled: true, version, createdAt: now, updatedAt: now };
  const setting = {
    uuid,
    shopUuid,
    pickupPointUuid: point.uuid,
    enabled: true,
    version,
    createdAt: now,
    updatedAt: now,
  };
  const page = (items: unknown[]) => ({ items, meta: { limit: 20, nextToken: null } });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), ApiFulfillmentV1Module],
    })
      .overrideProvider(FULFILLMENT_COMMAND_SERVICE)
      .useValue({ send })
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalGuards(
      new SessionAuthGuard(
        new Reflector(),
        {
          verify: jest.fn(async () => ({ data: { status: 'active', userId: actorUuid }, meta: {} })),
        } as unknown as SessionService,
        { read: (req) => (req.headers.cookie === 'admin.sid=test' ? 'session' : null) } as unknown as AuthCookieService,
        {
          build: () => ({ fingerprint: 'test', clientType: 'web', gateway: 'admin_gw', device: 'test' }),
        } as unknown as AuthSessionContextService,
      ),
    );
    await app.init();
  });
  beforeEach(() => send.mockReset().mockReturnValue(of(point)));
  afterAll(async () => app.close());

  it('requires Admin authentication for pickup catalog and shop assignments', async () => {
    for (const route of [
      'pickup-points',
      `shops/${shopUuid}/pickup-point-settings`,
      `shops/${shopUuid}/method-settings`,
    ]) {
      await request(app.getHttpServer()).get(`/v1/fulfillment/${route}`).expect(401);
    }
    await request(app.getHttpServer()).post('/v1/fulfillment/pickup-points').send({}).expect(401);
    expect(send).not.toHaveBeenCalled();
  });

  it('saves a complete selection change with one authenticated command and nested validation', async () => {
    const commandId = randomUUID();
    const methods = [{ methodCode: method.code, expectedVersion: version, enabled: false }];
    const pickupPoints = [{ pickupPointUuid: point.uuid, expectedVersion: '0', enabled: true }];
    send.mockReturnValue(of({ shopUuid, methods: [option], pickupPoints: [setting], privateField: 'secret' }));
    const result = await request(app.getHttpServer())
      .put(`/v1/fulfillment/shops/${shopUuid}/settings`)
      .set('cookie', 'admin.sid=test')
      .send({ commandId, methods, pickupPoints, actorUuid: randomUUID(), shopUuid: randomUUID() })
      .expect(200);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      { cmd: 'fulfillment.shop.saveSettings' },
      { commandId, methods, pickupPoints, shopUuid, actorUuid },
    );
    expect(result.body).not.toHaveProperty('privateField');
    expect(result.body.methods[0].version).toBe(version);
    expect(result.headers['cache-control']).toBe('no-store');
    send.mockClear();
    for (const bad of [
      { methods: [{ ...methods[0], enabled: 'true' }], pickupPoints },
      { methods: [...methods, ...methods], pickupPoints },
      { methods, pickupPoints: [{ ...pickupPoints[0], pickupPointUuid: 'invalid' }] },
      { methods },
    ]) {
      await request(app.getHttpServer())
        .put(`/v1/fulfillment/shops/${shopUuid}/settings`)
        .set('cookie', 'admin.sid=test')
        .send({ commandId, ...bad })
        .expect(400);
    }
    await request(app.getHttpServer())
      .put(`/v1/fulfillment/shops/${shopUuid}/settings`)
      .send({ commandId, methods, pickupPoints })
      .expect(401);
    expect(send).not.toHaveBeenCalled();
  });

  it('forwards pagination and disabled records, stripping undeclared service fields', async () => {
    send.mockReturnValue(
      of({
        items: [{ ...point, enabled: false, privateField: 'secret' }],
        meta: { limit: 20, nextToken: 'next' },
        totalRows: 10,
      }),
    );
    const response = await request(app.getHttpServer())
      .get('/v1/fulfillment/pickup-points')
      .query({ limit: 20, nextToken: 'cursor' })
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(send).toHaveBeenCalledWith({ cmd: 'fulfillment.pickupPoint.list' }, { limit: 20, nextToken: 'cursor' });
    expect(response.body).toEqual({ items: [{ ...point, enabled: false }], meta: { limit: 20, nextToken: 'next' } });
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('creates a standalone point using the verified actor without shop or address references', async () => {
    const commandId = randomUUID();
    await request(app.getHttpServer())
      .post('/v1/fulfillment/pickup-points')
      .set('cookie', 'admin.sid=test')
      .send({
        commandId,
        actorUuid: randomUUID(),
        shopUuid: randomUUID(),
        addressUuid: randomUUID(),
        name: ' ПВЗ ',
        address: ' Адрес ',
        enabled: true,
      })
      .expect(201);
    expect(send).toHaveBeenCalledWith(
      { cmd: 'fulfillment.pickupPoint.create' },
      { commandId, actorUuid, name: 'ПВЗ', address: 'Адрес', enabled: true, instructions: null },
    );
  });

  it('removes method catalog reads and mutations from the admin API', async () => {
    await request(app.getHttpServer()).get('/v1/fulfillment/methods').set('cookie', 'admin.sid=test').expect(404);
    await request(app.getHttpServer())
      .post('/v1/fulfillment/methods')
      .set('cookie', 'admin.sid=test')
      .send({})
      .expect(404);
    await request(app.getHttpServer())
      .patch('/v1/fulfillment/methods/pickup')
      .set('cookie', 'admin.sid=test')
      .send({})
      .expect(404);
    expect(send).not.toHaveBeenCalled();
  });

  it('rejects former shipping and arbitrary method codes before calling Fulfillment', async () => {
    for (const code of ['shipping', randomUUID()]) {
      await request(app.getHttpServer())
        .put(`/v1/fulfillment/shops/${shopUuid}/options/${code}`)
        .set('cookie', 'admin.sid=test')
        .send({ commandId: randomUUID(), expectedVersion: '0', enabled: true })
        .expect(400);
    }
    expect(send).not.toHaveBeenCalled();
  });

  it('takes the point identity from the route and keeps exact string versions', async () => {
    const body = {
      commandId: randomUUID(),
      expectedVersion: version,
      name: point.name,
      address: point.address,
      enabled: false,
      instructions: null,
    };
    await request(app.getHttpServer())
      .patch(`/v1/fulfillment/pickup-points/${uuid}`)
      .set('cookie', 'admin.sid=test')
      .send({ ...body, uuid: randomUUID(), shopUuid: randomUUID(), carrierUuid: randomUUID() })
      .expect(200);
    expect(send).toHaveBeenCalledWith({ cmd: 'fulfillment.pickupPoint.update' }, { ...body, uuid, actorUuid });
  });

  it('enables a system method for one shop without changing the catalog', async () => {
    send.mockReturnValue(of(option));
    const body = { commandId: randomUUID(), expectedVersion: '0', enabled: true };
    await request(app.getHttpServer())
      .put(`/v1/fulfillment/shops/${shopUuid}/options/${method.code}`)
      .set('cookie', 'admin.sid=test')
      .send({ ...body, name: 'Unwanted override', sortOrder: 100, shopUuid: randomUUID() })
      .expect(200);
    expect(send).toHaveBeenCalledWith(
      { cmd: 'fulfillment.shop.setOption' },
      { ...body, actorUuid, shopUuid, methodCode: method.code },
    );
  });

  it('connects a catalog point to a shop without modifying the catalog', async () => {
    send.mockReturnValue(of(setting));
    const body = { commandId: randomUUID(), expectedVersion: '0', enabled: true };
    await request(app.getHttpServer())
      .put(`/v1/fulfillment/shops/${shopUuid}/pickup-points/${point.uuid}`)
      .set('cookie', 'admin.sid=test')
      .send({ ...body, name: 'Ignored', address: 'Ignored', pickupPointUuid: randomUUID() })
      .expect(200);
    expect(send).toHaveBeenCalledWith(
      { cmd: 'fulfillment.shop.setPickupPoint' },
      { ...body, actorUuid, shopUuid, pickupPointUuid: point.uuid },
    );
  });

  it('preserves nullable assignments and validates nested catalog responses', async () => {
    send.mockReturnValue(of(page([{ point: { ...point, secret: true }, setting: null }])));
    const route = `/v1/fulfillment/shops/${shopUuid}/pickup-point-settings`;
    const response = await request(app.getHttpServer())
      .get(route)
      .query({ limit: 20 })
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(response.body).toEqual(page([{ point, setting: null }]));
    send.mockReturnValue(of({ point, setting: null }));
    await request(app.getHttpServer()).get(`${route}/${point.uuid}`).set('cookie', 'admin.sid=test').expect(200);
    send.mockReturnValue(of({ point }));
    await request(app.getHttpServer()).get(`${route}/${point.uuid}`).set('cookie', 'admin.sid=test').expect(502);
    send.mockReturnValue(of({ method, setting: null }));
    await request(app.getHttpServer())
      .get(`/v1/fulfillment/shops/${shopUuid}/method-settings/${method.code}`)
      .set('cookie', 'admin.sid=test')
      .expect(200);
  });

  it('removes carrier and shop-owned address/point mutation routes', async () => {
    for (const route of [
      'carriers',
      `carriers/${uuid}/pickup-points`,
      `shops/${shopUuid}/addresses`,
      `shops/${shopUuid}/carrier-settings`,
    ]) {
      await request(app.getHttpServer()).get(`/v1/fulfillment/${route}`).set('cookie', 'admin.sid=test').expect(404);
    }
    await request(app.getHttpServer())
      .post(`/v1/fulfillment/shops/${shopUuid}/pickup-points`)
      .set('cookie', 'admin.sid=test')
      .send({})
      .expect(404);
    expect(send).not.toHaveBeenCalled();
  });

  it.each([0, 1, '0', '-1', '1.2'])('rejects invalid update version %s', async (expectedVersion) => {
    await request(app.getHttpServer())
      .patch(`/v1/fulfillment/pickup-points/${uuid}`)
      .set('cookie', 'admin.sid=test')
      .send({ commandId: randomUUID(), expectedVersion, name: point.name, address: point.address, enabled: false })
      .expect(400);
    expect(send).not.toHaveBeenCalled();
  });
  it('reads a bounded batch of shop summaries under the existing Admin session', async () => {
    const summary = {
      shopUuid,
      ready: true,
      methodCount: 1,
      methodNames: ['Способ'],
      pointCount: 1,
      pointNames: ['ПВЗ'],
    };
    send.mockReturnValue(of([summary]));
    const response = await request(app.getHttpServer())
      .get('/v1/fulfillment/shop-summaries')
      .query({ shopUuids: shopUuid })
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(response.body).toEqual([summary]);
    expect(send).toHaveBeenCalledWith({ cmd: 'fulfillment.shop.summaries' }, { shopUuids: [shopUuid] });
    send.mockClear();
    await request(app.getHttpServer())
      .get('/v1/fulfillment/shop-summaries')
      .query({ shopUuids: 'invalid' })
      .set('cookie', 'admin.sid=test')
      .expect(400);
    expect(send).not.toHaveBeenCalled();
  });
});
