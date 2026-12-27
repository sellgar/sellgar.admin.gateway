import 'reflect-metadata';
import { describe, expect, it, jest } from '@jest/globals';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { of } from 'rxjs';

import { CategoryFieldsDto } from '../controller/dto/category-fields.dto';
import { CategoryEntity } from '../entity/category.entity';
import { CategoryGateway } from './category.gateway';

describe('Category code gateway contract', () => {
  const uuid = '4b4f8ced-78c1-41ed-80cc-901d540a0ba7';
  const fields = { parentUuid: null, name: 'Категория', description: null };
  const category = {
    ...fields,
    uuid,
    shopUuid: uuid,
    version: 1,
    sortOrder: 0,
    createdAt: '2026-12-27T00:00:00.000Z',
    updatedAt: '2026-12-27T00:00:00.000Z',
    code: 'kategoriya',
  };

  it('passes explicit codes through create/update and preserves the read model', async () => {
    const send = jest.fn().mockReturnValue(of(category));
    const gateway = new CategoryGateway({ send } as never);
    expect((await gateway.create({ ...fields, shopUuid: uuid, code: 'kategoriya' })).code).toBe('kategoriya');
    expect(send).toHaveBeenLastCalledWith(
      { cmd: 'store.category.create' },
      expect.objectContaining({ code: 'kategoriya', shopUuid: uuid }),
    );
    expect((await gateway.update(uuid, { ...fields, expectedVersion: 1, code: 'new-code' })).code).toBe('kategoriya');
    expect(send).toHaveBeenLastCalledWith(
      { cmd: 'store.category.update' },
      expect.objectContaining({ code: 'new-code', uuid }),
    );
  });

  it('keeps old callers without code and historical category events valid', async () => {
    const dto = plainToInstance(CategoryFieldsDto, fields, { excludeExtraneousValues: true });
    expect(await validate(dto)).toEqual([]);
    const { code, ...legacy } = category;
    expect(await validate(plainToInstance(CategoryEntity, legacy, { excludeExtraneousValues: true }))).toEqual([]);
  });

  it.each([null, '', 'UPPER', 'a/b', '..', 'a b', '-a', 'a-'])('rejects invalid code %s', async (code) => {
    const dto = plainToInstance(CategoryFieldsDto, { ...fields, code }, { excludeExtraneousValues: true });
    expect((await validate(dto)).some((error) => error.property === 'code')).toBe(true);
  });
});
