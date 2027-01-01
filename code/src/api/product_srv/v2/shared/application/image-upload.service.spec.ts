import { ImageUploadService } from './image-upload.service';
import { FileGateway } from '../../../../file_srv/v1/file/file.gateway';
import { randomUUID } from 'node:crypto';

describe('Owned image locations', () => {
  const files = { uploadOne: jest.fn(), deleteByUuid: jest.fn() };
  const service = new ImageUploadService(files as unknown as FileGateway);
  beforeEach(() => {
    jest.resetAllMocks();
    files.deleteByUuid.mockResolvedValue(undefined);
  });
  it('returns a ready storage path with an attachment ID independent of the File ID', async () => {
    const file = {
      uuid: randomUUID(),
      name: 'photo.webp',
      storageKey: 'images/object.webp',
      mime: 'image/webp',
      size: 32,
    };
    files.uploadOne.mockResolvedValue(file);
    const uploaded: (typeof file)[] = [];
    const result = await service.resolve(
      [{ localId: 'photo' }],
      [
        {
          fieldname: 'image:photo',
          originalname: 'photo.png',
          mimetype: 'image/png',
          size: 1,
          buffer: Buffer.from('x'),
        },
      ],
      uploaded,
    );
    expect(result).toEqual([
      { imageUuid: expect.any(String), source: 's3', path: file.storageKey, fileName: file.name, sortOrder: 0 },
    ]);
    expect(result[0].imageUuid).not.toBe(file.uuid);
    expect(uploaded).toEqual([file]);
    await service.rollback(uploaded);
    expect(files.deleteByUuid).toHaveBeenCalledWith(file.uuid);
  });
  it('infers source and preserves owned locations without File RPC or rollback ownership', async () => {
    const imageUuid = randomUUID(),
      uploaded: never[] = [];
    const result = await service.resolve(
      [
        { imageUuid, path: 'images/preserved.webp', fileName: 'preserved.webp' },
        { path: 'https://video.example.test/watch?v=123' },
      ],
      [],
      uploaded,
    );
    expect(result[0]).toMatchObject({ imageUuid, source: 's3', path: 'images/preserved.webp' });
    expect(result[1]).toMatchObject({ source: 'external', path: 'https://video.example.test/watch?v=123' });
    expect(files.uploadOne).not.toHaveBeenCalled();
    await service.rollback(uploaded);
    expect(files.deleteByUuid).not.toHaveBeenCalled();
  });
  it.each([
    { path: 'images/../bad' },
    { path: 'javascript:bad' },
    { source: 's3' as const, path: 'https://example.test/a' },
  ])('rejects an invalid or mismatched location %j', async (reference) => {
    await expect(service.resolve([reference], [], [])).rejects.toThrow();
    expect(files.uploadOne).not.toHaveBeenCalled();
  });
});
