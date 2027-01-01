import { ConfigService } from '@nestjs/config';
import { of } from 'rxjs';
import { FileGateway } from './file.gateway';

describe('Unified File adapter', () => {
  const http = { axiosRef: { post: jest.fn(), get: jest.fn() } };
  const rpc = { send: jest.fn() };
  const gateway = new FileGateway(new ConfigService({ API_FILE_SRV: 'http://file' }), http as never, rpc as never);
  beforeEach(() => jest.resetAllMocks());

  it('uploads bytes and metadata in one request without a second create command', async () => {
    const bytes = Buffer.from('image');
    const record = { uuid: 'uuid', status: 'ready', path: 'images/uuid.webp' };
    http.axiosRef.post.mockResolvedValue({ data: record });
    await expect(
      gateway.uploadOne({ buffer: bytes, originalname: 'Фото.png', mimetype: 'image/png' }, 'image'),
    ).resolves.toBe(record);
    expect(http.axiosRef.post).toHaveBeenCalledWith('http://file/internal/files', bytes, {
      params: {
        uuid: expect.any(String),
        name: 'Фото.png',
        mime: 'image/png',
        profile: 'image',
        folderUuid: undefined,
      },
      headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': bytes.length },
    });
    expect(rpc.send).not.toHaveBeenCalled();
  });

  it('delegates deletion once to File without reading metadata or calling Media', async () => {
    rpc.send.mockReturnValue(of({ status: 'deleted' }));
    await gateway.deleteByUuid('uuid');
    expect(rpc.send.mock.calls).toEqual([[{ cmd: 'file.delete' }, { uuid: 'uuid' }]]);
  });

  it('propagates upload failure without an unsafe cleanup request', async () => {
    http.axiosRef.post.mockRejectedValue(new Error('connection lost'));
    await expect(
      gateway.uploadOne({ buffer: Buffer.from('file'), originalname: 'file', mimetype: 'text/plain' }, 'raw'),
    ).rejects.toThrow('connection lost');
    expect(rpc.send).not.toHaveBeenCalled();
  });
});
