import { ConflictException } from '@nestjs/common';
import { CategoryService } from './category.service';

describe('Category image upload orchestration', () => {
  const uuid = '4b4f8ced-78c1-41ed-80cc-901d540a0ba7';
  const imageUuid = '16b16fc6-d252-4846-8840-c9241749711e';
  const input = { shopUuid: uuid, parentUuid: null, name: 'Категория', description: null };
  const fixture = () => {
    const categories = { create: jest.fn().mockResolvedValue({ uuid }), update: jest.fn().mockResolvedValue({ uuid }) };
    const uploads = { resolve: jest.fn().mockResolvedValue([{ imageUuid, sortOrder: 0 }]), rollback: jest.fn() };
    return { categories, uploads, service: new CategoryService(categories as never, uploads as never) };
  };
  it('passes uploaded image references to Store and preserves UUIDs', async () => {
    const f = fixture();
    const files = [{ fieldname: 'image:local', buffer: Buffer.from('image') }];
    await f.service.create({ ...input, images: [{ localId: 'local' }] }, files as never);
    expect(f.uploads.resolve).toHaveBeenCalledWith([{ localId: 'local' }], files, []);
    expect(f.categories.create).toHaveBeenCalledWith({ ...input, images: [{ imageUuid, sortOrder: 0 }] });
    expect(f.uploads.rollback).not.toHaveBeenCalled();
  });
  it('omitted images preserve the current image; [] removes it explicitly', async () => {
    const f = fixture();
    await f.service.update(uuid, { ...input, expectedVersion: 2 }, []);
    expect(f.uploads.resolve).not.toHaveBeenCalled();
    expect(f.categories.update).toHaveBeenLastCalledWith(uuid, { ...input, expectedVersion: 2, images: undefined });
    f.uploads.resolve.mockResolvedValueOnce([]);
    await f.service.update(uuid, { ...input, expectedVersion: 2, images: [] }, []);
    expect(f.categories.update).toHaveBeenLastCalledWith(uuid, { ...input, expectedVersion: 2, images: [] });
  });
  it('rolls back newly uploaded files when Store rejects the save', async () => {
    const f = fixture();
    const uploaded = { uuid: imageUuid };
    f.uploads.resolve.mockImplementation(async (_refs, _files, files) => {
      files.push(uploaded);
      return [{ imageUuid, sortOrder: 0 }];
    });
    f.categories.update.mockRejectedValue(new ConflictException('Version conflict'));
    await expect(
      f.service.update(uuid, { ...input, expectedVersion: 1, images: [{ localId: 'new' }] }, []),
    ).rejects.toThrow('Version conflict');
    expect(f.uploads.rollback).toHaveBeenCalledWith([uploaded]);
  });
  it('preserves uploaded files when the save result is uncertain', async () => {
    const f = fixture();
    f.categories.update.mockRejectedValue(new Error('Transport disconnected after commit'));
    await expect(
      f.service.update(uuid, { ...input, expectedVersion: 1, images: [{ localId: 'new' }] }, []),
    ).rejects.toThrow('Transport disconnected');
    expect(f.uploads.rollback).not.toHaveBeenCalled();
  });
  it('rejects a missing multipart file before submitting a destructive replacement', async () => {
    const f = fixture();
    f.uploads.resolve.mockResolvedValueOnce([]);
    await expect(
      f.service.update(uuid, { ...input, expectedVersion: 1, images: [{ localId: 'missing' }] }, []),
    ).rejects.toThrow('Не найден файл');
    expect(f.categories.update).not.toHaveBeenCalled();
  });
});
