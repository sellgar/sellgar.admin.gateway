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

import { ApiOrderV1Module } from '../api.module';
import { ORDER_COMMAND_SERVICE } from '../data/order-service.constants';

describe('Admin Order HTTP boundary', () => {
  let app: INestApplication;
  const send = jest.fn();
  const uuid = randomUUID(),
    actorUuid = randomUUID(),
    recordUuid = randomUUID();
  const now = new Date().toISOString();
  const order = {
    uuid,
    owner: { kind: 'unknown', user: null },
    externalUuid: '7K3M-9R2D',
    version: '9007199254740993',
    status: 'paid',
    snapshotVersion: 1,
    snapshot: {
      shop: { uuid: randomUUID(), name: 'Магазин' },
      currencyCode: 'RUB',
      itemsTotal: '120.00',
      items: [
        {
          recordUuid,
          offerUuid: randomUUID(),
          productUuid: randomUUID(),
          variantUuid: randomUUID(),
          productName: 'Тарелка',
          variantName: 'Белая',
          article: null,
          clarifications: [],
          imageUuid: null,
          quantity: 2,
          unitPrice: { uuid: randomUUID(), value: '60.00', currencyCode: 'RUB' },
          subtotal: '120.00',
        },
      ],
    },
    email: 'buyer@example.org',
    phone: '+79991234567',
    paymentUuid: randomUUID(),
    paymentProvider: 'test',
    paymentDueAt: now,
    failureCode: null,
    management: {
      items: [
        {
          recordUuid,
          quantity: 2,
          subtotal: '120.00',
          cancelledQuantity: 0,
          fulfilledQuantity: 0,
          returnedQuantity: 0,
          restockedQuantity: 0,
        },
      ],
      currentTotal: '120.00',
      paidAmount: '120.00',
      refundedAmount: '0.00',
      refundPendingAmount: '0.00',
      refundDueAmount: '0.00',
      inProcess: false,
    },
    operations: [],
    createdAt: now,
    updatedAt: now,
    accessToken: 'must-not-leak',
    accessTokenHash: 'private',
  };
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), ApiOrderV1Module],
    })
      .overrideProvider(ORDER_COMMAND_SERVICE)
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
        {
          read: (req) => (req.headers.cookie === 'admin.sid=test' ? 'session' : null),
        } as unknown as AuthCookieService,
        {
          build: () => ({ fingerprint: 'test', clientType: 'web', gateway: 'admin_gw', device: 'test' }),
        } as unknown as AuthSessionContextService,
      ),
    );
    await app.init();
  });
  beforeEach(() =>
    send
      .mockReset()
      .mockImplementation(({ cmd }) =>
        of(cmd === 'order.admin.getAll' ? { items: [order], meta: { nextToken: null } } : order),
      ),
  );
  afterAll(async () => app.close());

  it('requires the existing Admin session; buyer capability is insufficient', async () => {
    await request(app.getHttpServer()).get(`/v1/orders/${uuid}`).set('authorization', 'Bearer buyer-link').expect(401);
    expect(send).not.toHaveBeenCalled();
  });
  it('forwards cursor filters and returns no count or private buyer credentials', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/orders')
      .query({ search: 'тарелка', status: 'paid', limit: 20, nextToken: 'cursor' })
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(send).toHaveBeenCalledWith(
      { cmd: 'order.admin.getAll' },
      expect.objectContaining({ search: 'тарелка', status: 'paid', limit: 20, nextToken: 'cursor' }),
    );
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.meta).toEqual({ nextToken: null });
    expect(response.body.items[0]).not.toHaveProperty('operations');
    expect(response.body.items[0]).not.toHaveProperty('accessToken');
    expect(response.body.items[0]).not.toHaveProperty('accessTokenHash');
    expect(response.body.items[0].management.currentTotal).toBe('120.00');
  });
  it('keeps order contacts separate from buyer login identifiers', async () => {
    const user = { name: 'Buyer', surname: null, patronymic: null };
    send.mockReturnValue(
      of({
        items: [
          {
            ...order,
            email: 'order@example.org',
            phone: '+79991234567',
            owner: {
              kind: 'user',
              user: { ...user, login: 'private', email: 'login@example.org', phone: '+79997654321' },
            },
          },
        ],
        meta: { nextToken: null },
      }),
    );
    const response = await request(app.getHttpServer()).get('/v1/orders').set('cookie', 'admin.sid=test').expect(200);
    expect(response.body.items[0].owner).toEqual({ kind: 'user', user });
    expect(response.body.items[0].email).toBe('order@example.org');
    expect(response.body.items[0].phone).toBe('+79991234567');
  });
  it.each(['partially_returned', 'returned'])('passes the %s filter and response status', async (status) => {
    send.mockReturnValue(of({ items: [{ ...order, status }], meta: { nextToken: null } }));
    const response = await request(app.getHttpServer())
      .get('/v1/orders')
      .query({ status, limit: 20 })
      .set('cookie', 'admin.sid=test')
      .expect(200);
    expect(response.body.items[0].status).toBe(status);
    expect(send).toHaveBeenCalledWith({ cmd: 'order.admin.getAll' }, expect.objectContaining({ status }));
  });

  it.each(['adjust', 'reduce', 'cancel', 'fulfill', 'return', 'restock', 'refund'])(
    'sends %s with the verified actor and stable command ID, never client money',
    async (kind) => {
      const commandId = randomUUID();
      const input = {
        commandId,
        expectedVersion: order.version,
        reason: '  По просьбе покупателя  ',
        actorUuid: randomUUID(),
        actor: { kind: 'unknown', user: null },
        amount: '999.00',
        ...(['adjust', 'reduce', 'fulfill', 'return', 'restock'].includes(kind)
          ? { items: [{ recordUuid, quantity: 1 }] }
          : {}),
      };
      for (let retry = 0; retry < 2; retry++)
        await request(app.getHttpServer())
          .post(`/v1/orders/${uuid}/${kind}`)
          .set('cookie', 'admin.sid=test')
          .send(input)
          .expect(201);
      expect(send).toHaveBeenCalledTimes(2);
      const payload = send.mock.calls[0][1];
      expect(payload).toEqual(
        expect.objectContaining({
          orderUuid: uuid,
          actorUuid,
          commandId,
          expectedVersion: order.version,
          reason: 'По просьбе покупателя',
        }),
      );
      expect(payload).not.toHaveProperty('amount');
      expect(send.mock.calls[1][1]).toEqual(payload);
    },
  );
  it('rejects bad quantities, empty reason and stale-version formats before RMQ', async () => {
    const input = {
      commandId: randomUUID(),
      expectedVersion: '1',
      reason: 'Причина',
      items: [{ recordUuid, quantity: -1 }],
    };
    await request(app.getHttpServer())
      .post(`/v1/orders/${uuid}/reduce`)
      .set('cookie', 'admin.sid=test')
      .send(input)
      .expect(400);
    await request(app.getHttpServer())
      .post(`/v1/orders/${uuid}/cancel`)
      .set('cookie', 'admin.sid=test')
      .send({ ...input, reason: '  ' })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/v1/orders/${uuid}/refund`)
      .set('cookie', 'admin.sid=test')
      .send({ ...input, expectedVersion: 2 })
      .expect(400);
    expect(send).not.toHaveBeenCalled();
  });
});
