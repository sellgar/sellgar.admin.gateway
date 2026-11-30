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
});
