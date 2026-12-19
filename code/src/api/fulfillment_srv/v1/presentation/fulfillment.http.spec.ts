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
    carrierUuid = randomUUID(),
    uuid = randomUUID();
  const now = new Date().toISOString();
  const version = '9007199254740993';
  const carrier = {
    uuid: carrierUuid,
    code: 'post',
    name: 'Почта',
    enabled: true,
    version,
    createdAt: now,
    updatedAt: now,
  };
  const point = {
    uuid,
    shopUuid,
    addressUuid: randomUUID(),
    name: 'Пункт',
    instructions: null,
    enabled: true,
    version,
    createdAt: now,
    updatedAt: now,
  };
  const carrierPoint = {
    uuid,
    carrierUuid,
    code: 'MSK-1',
    name: 'ПВЗ',
    address: 'Москва',
    instructions: null,
    enabled: true,
    version,
    createdAt: now,
    updatedAt: now,
  };
  const option = {
    uuid,
    shopUuid,
    methodCode: 'pickup',
    name: 'Самовывоз',
    enabled: true,
    sortOrder: 0,
    version,
    createdAt: now,
    updatedAt: now,
  };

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
  beforeEach(() => send.mockReset().mockReturnValue(of(carrier)));
  afterAll(async () => app.close());

  it('requires Admin authentication for reads and writes', async () => {
    await request(app.getHttpServer()).get('/v1/fulfillment/carriers').expect(401);
    await request(app.getHttpServer()).post('/v1/fulfillment/carriers').send({}).expect(401);
    await request(app.getHttpServer()).get(`/v1/fulfillment/shops/${shopUuid}/carrier-settings`).expect(401);
    expect(send).not.toHaveBeenCalled();
  });

  it('forwards cursor filters, retains disabled carriers and strips service-only fields', async () => {
    send.mockReturnValue(
      of({
        items: [{ ...carrier, enabled: false, secret: 'private' }],
        meta: { limit: 20, nextToken: 'next' },
        totalRows: 10,
      }),
    );
    const response = await request(app.getHttpServer())
      .get('/v1/fulfillment/carriers')
      .query({ limit: 20, nextToken: 'cursor' })
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(send).toHaveBeenCalledWith(
      { cmd: 'fulfillment.carrier.list' },
      expect.objectContaining({ limit: 20, nextToken: 'cursor' }),
    );
    expect(response.body).toEqual({ items: [{ ...carrier, enabled: false }], meta: { limit: 20, nextToken: 'next' } });
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('uses the verified actor and preserves the client command ID', async () => {
    const commandId = randomUUID();
    await request(app.getHttpServer())
      .post('/v1/fulfillment/carriers')
      .set('cookie', 'admin.sid=test')
      .send({ commandId, actorUuid: randomUUID(), code: 'post', name: ' Почта ', enabled: false })
      .expect(201);
    expect(send).toHaveBeenCalledWith(
      { cmd: 'fulfillment.carrier.create' },
      { commandId, actorUuid, code: 'post', name: 'Почта', enabled: false },
    );
  });

  it('takes shop and point IDs from the route, keeping versions as strings', async () => {
    send.mockReturnValue(of(point));
    const commandId = randomUUID();
    await request(app.getHttpServer())
      .patch(`/v1/fulfillment/shops/${shopUuid}/pickup-points/${uuid}`)
      .set('cookie', 'admin.sid=test')
      .send({
        commandId,
        expectedVersion: version,
        shopUuid: randomUUID(),
        uuid: randomUUID(),
        actorUuid: randomUUID(),
        addressUuid: point.addressUuid,
        name: 'Пункт',
        enabled: true,
        instructions: null,
      })
      .expect(200);
    expect(send).toHaveBeenCalledWith(
      { cmd: 'fulfillment.pickupPoint.update' },
      {
        commandId,
        expectedVersion: version,
        shopUuid,
        uuid,
        actorUuid,
        addressUuid: point.addressUuid,
        name: 'Пункт',
        enabled: true,
        instructions: null,
      },
    );
  });

  it('creates shop settings with version zero and validates the method', async () => {
    send.mockReturnValue(of(option));
    const body = { commandId: randomUUID(), expectedVersion: '0', name: 'Самовывоз', enabled: true, sortOrder: 0 };
    await request(app.getHttpServer())
      .put(`/v1/fulfillment/shops/${shopUuid}/options/pickup`)
      .set('cookie', 'admin.sid=test')
      .send(body)
      .expect(200);
    expect(send).toHaveBeenCalledWith(
      { cmd: 'fulfillment.shop.setOption' },
      { ...body, actorUuid, shopUuid, methodCode: 'pickup' },
    );
    send.mockClear();
    await request(app.getHttpServer())
      .put(`/v1/fulfillment/shops/${shopUuid}/options/teleport`)
      .set('cookie', 'admin.sid=test')
      .send(body)
      .expect(400);
    expect(send).not.toHaveBeenCalled();
  });

  it('returns the finite arrays of shop options and methods', async () => {
    send.mockReturnValueOnce(of([option]));
    const options = await request(app.getHttpServer())
      .get(`/v1/fulfillment/shops/${shopUuid}/options`)
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(options.body).toEqual([option]);
    const method = { code: 'pickup', name: 'Самовывоз', enabled: true, version, createdAt: now, updatedAt: now };
    send.mockReturnValueOnce(of([method]));
    const methods = await request(app.getHttpServer())
      .get('/v1/fulfillment/methods')
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(methods.body).toEqual([method]);
  });

  it('rejects a malformed nested service response', async () => {
    send.mockReturnValue(of({ items: [{ ...carrier, version: 1 }], meta: { nextToken: null } }));
    await request(app.getHttpServer()).get('/v1/fulfillment/carriers').set('cookie', 'admin.sid=test').expect(502);
  });

  it('scopes a carrier pickup point to the route carrier when disabling it', async () => {
    send.mockReturnValue(of({ ...carrierPoint, enabled: false }));
    const commandId = randomUUID();
    await request(app.getHttpServer())
      .patch(`/v1/fulfillment/carriers/${carrierUuid}/pickup-points/${uuid}`)
      .set('cookie', 'admin.sid=test')
      .send({
        commandId,
        expectedVersion: version,
        carrierUuid: randomUUID(),
        uuid: randomUUID(),
        code: 'MSK-1',
        name: 'ПВЗ',
        address: 'Москва',
        enabled: false,
      })
      .expect(200);
    expect(send).toHaveBeenCalledWith(
      { cmd: 'fulfillment.carrierPickupPoint.update' },
      expect.objectContaining({ commandId, expectedVersion: version, uuid, carrierUuid, actorUuid, enabled: false }),
    );
  });

  it.each([0, 1, '0', '-1', '1.2'])('rejects invalid update version %s', async (expectedVersion) => {
    await request(app.getHttpServer())
      .patch(`/v1/fulfillment/carriers/${carrierUuid}`)
      .set('cookie', 'admin.sid=test')
      .send({ commandId: randomUUID(), expectedVersion, name: 'Почта', enabled: false })
      .expect(400);
    expect(send).not.toHaveBeenCalled();
  });
  it('validates and preserves the paginated carrier settings without inventing absent assignments', async () => {
    send.mockReturnValue(
      of({
        items: [{ carrier: { ...carrier, privateField: 'hidden' }, setting: null }],
        meta: { limit: 1, nextToken: 'next' },
      }),
    );
    const response = await request(app.getHttpServer())
      .get(`/v1/fulfillment/shops/${shopUuid}/carrier-settings`)
      .query({ limit: 1, nextToken: 'cursor' })
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(response.body).toEqual({ items: [{ carrier, setting: null }], meta: { limit: 1, nextToken: 'next' } });
    expect(send).toHaveBeenCalledWith(
      { cmd: 'fulfillment.shop.carrierSettings' },
      { shopUuid, limit: 1, nextToken: 'cursor' },
    );
    expect(response.headers['cache-control']).toBe('no-store');
    send.mockReturnValue(of({ carrier, setting: null }));
    await request(app.getHttpServer())
      .get(`/v1/fulfillment/shops/${shopUuid}/carrier-settings/${carrierUuid}`)
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(send).toHaveBeenLastCalledWith({ cmd: 'fulfillment.shop.carrierSetting' }, { shopUuid, carrierUuid });
    send.mockReturnValue(of({ carrier }));
    await request(app.getHttpServer())
      .get(`/v1/fulfillment/shops/${shopUuid}/carrier-settings/${carrierUuid}`)
      .set('cookie', 'admin.sid=test')
      .expect(502);
  });

  it('keeps address projection facts in point reads but strips unrelated projection fields', async () => {
    const address = {
      uuid: point.addressUuid,
      shopUuid,
      type: 'pickup',
      address: 'Shop address',
      comment: null,
      present: false,
      sourceVersion: version,
    };
    send.mockReturnValue(of({ ...point, address: { ...address, privateField: 'hidden' } }));
    const response = await request(app.getHttpServer())
      .get(`/v1/fulfillment/shops/${shopUuid}/pickup-points/${uuid}`)
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(response.body).toEqual({ ...point, address });
    send.mockReturnValue(of(point));
    await request(app.getHttpServer())
      .get(`/v1/fulfillment/shops/${shopUuid}/pickup-points/${uuid}`)
      .set('cookie', 'admin.sid=test')
      .expect(502);
  });
});
