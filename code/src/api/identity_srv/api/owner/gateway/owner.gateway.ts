import { BadGatewayException, GatewayTimeoutException, Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';

import { OwnerCollectionEntity } from '../domain/owner-collection.entity';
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
  async getMany(ownerUuids: string[]): Promise<Map<string, OwnerEntity>> {
    const uniqueUuids = [...new Set(ownerUuids)];
    if (uniqueUuids.length === 0) return new Map();
    let result: unknown;
    try {
      result = await firstValueFrom(
        this.client.send({ cmd: 'identity.owner.getMany' }, { ownerUuids: uniqueUuids }).pipe(timeout(5000)),
      );
    } catch (error) {
      if (error instanceof TimeoutError) throw new GatewayTimeoutException('Identity service did not respond');
      throw error;
    }
    if (!result || typeof result !== 'object' || Array.isArray(result))
      throw new BadGatewayException('Invalid owners response');
    const collection = plainToInstance(OwnerCollectionEntity, result, { excludeExtraneousValues: true });
    if ((await validate(collection)).length) throw new BadGatewayException('Invalid owners response');
    const owners = new Map(collection.items.map((item) => [item.ownerUuid, item.owner]));
    if (
      collection.items.length !== uniqueUuids.length ||
      owners.size !== uniqueUuids.length ||
      uniqueUuids.some((uuid) => !owners.has(uuid)) ||
      collection.items.some(({ owner }) => (owner.kind === 'user') !== (owner.user !== null))
    ) {
      throw new BadGatewayException('Invalid owners response');
    }
    return owners;
  }
}
