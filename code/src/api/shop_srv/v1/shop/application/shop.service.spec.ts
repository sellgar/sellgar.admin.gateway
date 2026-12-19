import 'reflect-metadata';

import { plainToInstance } from 'class-transformer';
import { validateOrReject } from 'class-validator';

import { ShopServiceClient } from '../../shared/shop-service.client';
import { ShopServiceCommand } from '../../shared/shop-service.constants';
import { ShopEntity } from '../domain/shop.entity';
import { ShopPageEntity } from '../domain/shop-page.entity';
import { UpdateShopDto } from '../presentation/dto/update-shop.dto';
import { ShopService } from './shop.service';

describe('ShopService', () => {
  const createSubject = () => {
    const client = { request: jest.fn() } as unknown as ShopServiceClient;
    return { client, service: new ShopService(client) };
  };

  it('передаёт серверные фильтры в getAll', async () => {
    const { client, service } = createSubject();
    const query = { term: 'магазин', limit: 25, nextToken: 'bookmark' };

    await service.getAll(query);

    expect(client.request).toHaveBeenCalledWith(ShopServiceCommand.getAll, query, ShopPageEntity);
  });

  it('добавляет uuid маршрута в versioned update', async () => {
    const { client, service } = createSubject();
    const uuid = 'c7fd8d23-c843-4d47-8d23-33698a5f034f';
    const dto = { version: 4, name: 'Магазин' };

    await service.update(uuid, dto);

    expect(client.request).toHaveBeenCalledWith(ShopServiceCommand.update, { uuid, ...dto }, ShopEntity);
  });

  it('сохраняет UUID адреса после валидации HTTP body и передаёт его Shop', async () => {
    const { client, service } = createSubject();
    const uuid = 'c7fd8d23-c843-4d47-8d23-33698a5f034f';
    const addressUuid = '746abec4-9f55-400b-b64c-268ba5de1ab6';
    const dto = plainToInstance(UpdateShopDto, {
      version: 4,
      addresses: [{ uuid: addressUuid, type: 'pickup', address: 'Адрес' }],
    });
    await validateOrReject(dto, { whitelist: true, forbidNonWhitelisted: true });
    await service.update(uuid, dto);

    expect(client.request).toHaveBeenCalledWith(
      ShopServiceCommand.update,
      expect.objectContaining({
        uuid,
        addresses: [expect.objectContaining({ uuid: addressUuid })],
      }),
      ShopEntity,
    );
  });
});
