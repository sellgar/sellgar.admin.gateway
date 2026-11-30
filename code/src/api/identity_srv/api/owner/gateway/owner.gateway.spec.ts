import { BadGatewayException } from '@nestjs/common';
import { of, throwError } from 'rxjs';

import { OwnerGateway } from './owner.gateway';

describe('OwnerGateway', () => {
  const send = jest.fn();
  const gateway = new OwnerGateway({ send } as never);

  beforeEach(() => jest.resetAllMocks());

  it('uses the owner query and removes session/private fields', async () => {
    send.mockReturnValue(
      of({
        kind: 'user',
        secretHash: 'secret',
        user: { login: 'buyer', name: null, surname: null, patronymic: null, password: 'secret', uuid: 'internal' },
      }),
    );
    expect(await gateway.get('owner')).toEqual({
      kind: 'user',
      user: { login: 'buyer', name: null, surname: null, patronymic: null },
    });
    expect(send).toHaveBeenCalledWith({ cmd: 'identity.owner.get' }, { ownerUuid: 'owner' });
  });

  it.each([
    null,
    { kind: 'guest' },
    { kind: 'user', user: null },
    { kind: 'invalid', user: null },
    { kind: 'guest', user: { login: 'buyer', name: null, surname: null, patronymic: null } },
  ])('rejects an invalid owner contract: %p', async (payload) => {
    send.mockReturnValue(of(payload));
    await expect(gateway.get('owner')).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('does not hide an Identity outage behind Guest', async () => {
    const error = new Error('Identity unavailable');
    send.mockReturnValue(throwError(() => error));
    await expect(gateway.get('owner')).rejects.toBe(error);
  });
  const ownerUuid = 'a8feffbf-8481-4b90-92aa-ec2c692558b8';
  const expiresAt = '2026-12-30T12:00:00.000Z';
  const otherUuid = '10e177cf-8504-4ce1-b394-7a1b23fc31ff';

  it('resolves a deduplicated batch through one Identity request', async () => {
    send.mockReturnValue(of({ items: [{ ownerUuid, owner: { kind: 'guest', user: null, expiresAt } }] }));
    const owners = await gateway.getMany([ownerUuid, ownerUuid]);
    expect(owners.get(ownerUuid)).toEqual({ kind: 'guest', user: null, expiresAt });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ cmd: 'identity.owner.getMany' }, { ownerUuids: [ownerUuid] });
  });

  it('does not query Identity for an empty page', async () => {
    expect((await gateway.getMany([])).size).toBe(0);
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    { items: [] },
    { items: [{ ownerUuid, owner: { kind: 'guest', user: null, expiresAt: 'invalid' } }] },
    { items: [{ ownerUuid: otherUuid, owner: { kind: 'guest', user: null } }] },
    {
      items: [
        { ownerUuid, owner: { kind: 'guest', user: null } },
        { ownerUuid, owner: { kind: 'guest', user: null } },
      ],
    },
    { items: [{ ownerUuid, owner: { kind: 'user', user: null } }] },
  ])('rejects incomplete or inconsistent batch results %p', async (payload) => {
    send.mockReturnValue(of(payload));
    await expect(gateway.getMany([ownerUuid])).rejects.toBeInstanceOf(BadGatewayException);
  });
});
