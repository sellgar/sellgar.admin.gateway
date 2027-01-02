import { EntityManager } from 'typeorm';
import { EventContractError, InboxHandlerRegistry, OutboxWriter } from '@sellgar/outbox';
import { RealtimeHandler } from '../realtime.handler';

const manager = {} as EntityManager;
function setup() {
  const add = jest.fn().mockResolvedValue('event');
  const handler = new RealtimeHandler(new InboxHandlerRegistry(), { add } as unknown as OutboxWriter);
  return { handler, add };
}
describe('Admin durable notifications', () => {
  it('normalizes Product and writes the delivery in the inbox transaction', async () => {
    const { handler, add } = setup();
    const event = createEnvelope('product.updated', 'product', createProductPayload(), 4);
    await handler.validate(event);
    expect(add).not.toHaveBeenCalled();
    await handler.apply(manager, event);
    expect(add).toHaveBeenCalledWith(
      manager,
      expect.objectContaining({
        eventType: 'realtime.delivery.requested.v1',
        schemaVersion: 1,
        payload: expect.objectContaining({
          eventUuid: event.eventUuid,
          channel: 'products',
          payload: expect.objectContaining({ brand: expect.objectContaining({ code: 'brand' }), version: 7 }),
        }),
      }),
    );
  });
  it.each(['store.product.created', 'store.product.updated', 'store.product.archived'] as const)(
    'normalizes %s without a remote read',
    async (eventType) => {
      const { handler, add } = setup();
      const event = createEnvelope(eventType, 'store_product', createRawStoreProductPayload(), 2);
      await handler.validate(event);
      await handler.apply(manager, event);
      const delivery = add.mock.calls[0][1].payload;
      expect(delivery.channel).toBe('offers');
      expect(delivery.payload.offers[0].records[0]).toMatchObject({ article: 'BLUE-S', inventory: { available: 11 } });
    },
  );
  it.each(['store.category.created', 'store.category.updated'])(
    'keeps the category contract for %s',
    async (eventType) => {
      const { handler, add } = setup();
      const category = {
        uuid: '5b7e713c-f6c6-4450-b1dc-767a7458bf55',
        version: 2,
        shopUuid: '1d932a09-5015-4688-a50e-03822fdeb37c',
        parentUuid: null,
        code: 'tea',
        name: 'Чай',
        description: null,
        sortOrder: 0,
        createdAt: '2026-08-08T12:00:00.000Z',
        updatedAt: '2026-08-08T12:00:00.000Z',
        images: [],
      };
      const event = {
        eventUuid: '5a943eb6-4d4f-4c11-9962-08cf45e1697e',
        eventType,
        schemaVersion: 2,
        producer: 'store_srv',
        occurredAt: category.updatedAt,
        payload: category,
      };
      await handler.validate(event);
      await handler.apply(manager, event);
      expect(add.mock.calls[0][1].payload).toMatchObject({ channel: 'categories', eventType, payload: category });
    },
  );
  it('retains the accounting record price in a current Store event', async () => {
    const { handler, add } = setup();
    const payload = createRawStoreProductPayload();
    const record = payload.offers[0].records[0];
    const price = {
      uuid: '9b3530f1-f736-4c0f-a482-0287c4961ac4',
      recordUuid: record.uuid,
      value: '109990.00',
      currencyCode: 'RUB',
      currency: { code: 'RUB', value: 'руб.', order: 0, createdAt: payload.createdAt, updatedAt: payload.updatedAt },
      startsAt: payload.createdAt,
      endsAt: null,
      reason: null,
      createdAt: payload.createdAt,
    };
    const event = createEnvelope(
      'store.product.updated',
      'store_product',
      {
        ...payload,
        offers: [{ ...payload.offers[0], records: [{ ...record, currentPrice: price, prices: [price] }] }],
      },
      3,
    );
    await handler.validate(event);
    await handler.apply(manager, event);
    const offer = add.mock.calls[0][1].payload.payload.offers[0];
    expect(offer).not.toHaveProperty('currentPrice');
    expect(offer.records[0].currentPrice).toMatchObject({ recordUuid: record.uuid, value: '109990.00' });
  });
  it('does not swallow an outbox write failure', async () => {
    const { handler, add } = setup();
    add.mockRejectedValue(new Error('DB unavailable'));
    await expect(
      handler.apply(manager, createEnvelope('product.updated', 'product', createProductPayload(), 4)),
    ).rejects.toThrow('DB unavailable');
  });
  it('rejects the wrong producer before inbox acceptance', async () => {
    const { handler, add } = setup();
    await expect(
      handler.validate({
        ...createEnvelope('product.updated', 'product', createProductPayload(), 4),
        producer: 'wrong',
      }),
    ).rejects.toBeInstanceOf(EventContractError);
    expect(add).not.toHaveBeenCalled();
  });
});

const createEnvelope = (
  eventType: 'product.updated' | 'store.product.created' | 'store.product.updated' | 'store.product.archived',
  producerType: 'product' | 'store_product',
  payload: Record<string, unknown>,
  schemaVersion = 1,
) => ({
  eventType,
  eventUuid: '5a943eb6-4d4f-4c11-9962-08cf45e1697e',
  occurredAt: '2026-08-08T12:00:00.000Z',
  payload,
  producer: producerType === 'product' ? 'product_srv' : 'store_srv',
  schemaVersion,
});

const createProductPayload = () => ({
  brandCode: 'brand',
  brand: {
    code: 'brand',
    name: 'Brand name',
    description: null,
    version: 1,
    images: [],
    createdAt: '2026-08-08T12:00:00.000Z',
    updatedAt: '2026-08-08T12:00:00.000Z',
  },
  uuid: '3a4752e0-c56d-4d72-8976-28438f680fb8',
  createdAt: '2026-08-08T12:00:00.000Z',
  description: 'Product description',
  name: 'Product',
  properties: [],
  status: 'active',
  typeUuid: 'f334ff3d-e8f7-4080-b8f0-35e66c4d876e',
  typeVersion: 3,
  updatedAt: '2026-08-08T12:00:00.000Z',
  variants: [],
  version: 7,
});

const createRawStoreProductPayload = () => ({
  createdAt: '2026-08-08T12:00:00.000Z',
  offers: [
    {
      uuid: 'b4de3e8e-adde-4408-a78b-a920f92962ce',
      storeProductUuid: '5b7e713c-f6c6-4450-b1dc-767a7458bf55',
      productUuid: '39782b12-1077-4b75-94d2-c783e2ce8817',
      variantUuid: '873878b3-8699-4e24-a14f-c3e9ead2fc36',
      version: 1,
      status: 'active',
      showing: true,
      prices: [],
      records: [
        {
          uuid: '7a061c70-7afc-4514-8d07-954885a8f15b',
          offerUuid: 'b4de3e8e-adde-4408-a78b-a920f92962ce',
          article: 'BLUE-S',
          order: 0,
          version: 1,
          clarifications: [{ position: 0, value: 'S евростандарт' }],
          inventory: {
            uuid: '07ab7c1d-48da-41d7-b6e9-07a70f55fba8',
            recordUuid: '7a061c70-7afc-4514-8d07-954885a8f15b',
            quantity: 12,
            reserved: 1,
            version: 2,
            updatedAt: '2026-08-08T12:00:00.000Z',
          },
          createdAt: '2026-08-08T12:00:00.000Z',
          updatedAt: '2026-08-08T12:00:00.000Z',
        },
      ],
      createdAt: '2026-08-08T12:00:00.000Z',
      updatedAt: '2026-08-08T12:00:00.000Z',
    },
  ],
  productUuid: '39782b12-1077-4b75-94d2-c783e2ce8817',
  shopUuid: '1d932a09-5015-4688-a50e-03822fdeb37c',
  showing: true,
  status: 'active',
  updatedAt: '2026-08-08T12:00:00.000Z',
  uuid: '5b7e713c-f6c6-4450-b1dc-767a7458bf55',
  version: 8,
});
