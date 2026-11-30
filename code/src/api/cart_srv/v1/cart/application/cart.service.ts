import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import { CartServiceClient } from '../../shared/cart-service.client';
import { CartServiceCommand } from '../../shared/cart-service.constants';
import { CartEntity } from '../domain/cart.entity';
import { CartListItemEntity } from '../domain/cart-list-item.entity';
import { CartListPageEntity } from '../domain/cart-list-page.entity';
import { CartReviewEntity } from '../domain/cart-review.entity';
import { OwnerGateway } from '../../../../identity_srv/api/owner/gateway/owner.gateway';
import { CartPageEntity } from '../domain/cart-page.entity';
import { GetAllCartsDto } from '../presentation/dto/get-all-carts.dto';
import { AddCartItemDto, RemoveCartItemDto, SetCartItemDto } from '../presentation/dto/cart-item.dto';
import { CartItemMutationEntity } from '../domain/cart-item-mutation.entity';

@Injectable()
export class CartService {
  constructor(
    private readonly client: CartServiceClient,
    private readonly owners: OwnerGateway,
  ) {}

  async getAll(query: GetAllCartsDto): Promise<CartListPageEntity> {
    const page = await this.client.request(CartServiceCommand.getAll, query, CartPageEntity);
    const owners = await this.owners.getMany(page.items.map((cart) => cart.ownerUuid));
    return Object.assign(new CartListPageEntity(), {
      items: page.items.map((cart) =>
        Object.assign(new CartListItemEntity(), cart, { owner: owners.get(cart.ownerUuid)! }),
      ),
      meta: page.meta,
    });
  }

  async getByUuid(uuid: string): Promise<CartReviewEntity> {
    const cart = await this.client.request(CartServiceCommand.getByUuid, { uuid }, CartEntity);
    const owner = await this.owners.get(cart.ownerUuid);

    return Object.assign(new CartReviewEntity(), cart, { owner });
  }

  add(cartUuid: string, input: AddCartItemDto) {
    return this.client.request(
      CartServiceCommand.add,
      { ...input, cartUuid, idempotencyKey: randomUUID() },
      CartItemMutationEntity,
    );
  }

  setQuantity(cartUuid: string, recordUuid: string, input: SetCartItemDto) {
    const { version, ...changes } = input;
    return this.client.request(
      CartServiceCommand.setQuantity,
      { ...changes, expectedItemVersion: version, cartUuid, recordUuid, idempotencyKey: randomUUID() },
      CartItemMutationEntity,
    );
  }

  remove(cartUuid: string, recordUuid: string, input: RemoveCartItemDto) {
    const { version, ...changes } = input;
    return this.client.request(
      CartServiceCommand.remove,
      { ...changes, expectedItemVersion: version, cartUuid, recordUuid, idempotencyKey: randomUUID() },
      CartItemMutationEntity,
    );
  }
}
