import { BadGatewayException, GatewayTimeoutException, Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';

import { OwnerEntity } from '../domain/owner.entity';

@Injectable()
export class OwnerGateway {
  constructor(@Inject('IDENTITY_SERVICE') private readonly client: ClientProxy) {}

  async get(ownerUuid: string): Promise<OwnerEntity> {
    let result: unknown;
    try {
      result = await firstValueFrom(this.client.send({ cmd: 'identity.owner.get' }, { ownerUuid }).pipe(timeout(5000)));
    } catch (error) {
      if (error instanceof TimeoutError) throw new GatewayTimeoutException('Identity service did not respond');
      throw error;
    }
    if (!result || typeof result !== 'object' || Array.isArray(result))
      throw new BadGatewayException('Invalid owner response');

    const owner = plainToInstance(OwnerEntity, result, { excludeExtraneousValues: true });
    if ((await validate(owner)).length || (owner.kind === 'user') !== (owner.user !== null))
      throw new BadGatewayException('Invalid owner response');

    return owner;
  }
}
