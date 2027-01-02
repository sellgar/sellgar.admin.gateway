import { legacyStoreProduct } from '../dto/legacy-store-product';
import { CategoryEntity } from '@/api/store_srv/v1/category/entity/category.entity';
import { CategoryChangedEventDto } from '../dto/category-changed-event.dto';
import { CATEGORY_CREATED_PATTERN, CATEGORY_UPDATED_PATTERN } from '../realtime.constants';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { EventContractError, EventEnvelope, InboxHandler, InboxHandlerRegistry, OutboxWriter } from '@sellgar/outbox';
import { EntityManager } from 'typeorm';
import { instanceToPlain, plainToInstance } from 'class-transformer';
import { validateOrReject } from 'class-validator';

import { ProductEntity } from '@/api/product_srv/v2/product/product.entity';
import { StoreProductEntity as RawStoreProductEntity } from '@/api/store_srv/v1/store-product/entity';

import { ProductUpdatedEventDto } from '../dto/product-updated-event.dto';
import { StoreProductChangedEventDto } from '../dto/store-product-changed-event.dto';
import {
  PRODUCT_UPDATED_PATTERN,
  STORE_PRODUCT_CREATED_PATTERN,
  STORE_PRODUCT_UPDATED_PATTERN,
  STORE_PRODUCT_ARCHIVED_PATTERN,
} from '../realtime.constants';
import { DeliveryRequestDto } from '../dto/delivery-request.dto';

@Injectable()
export class RealtimeHandler implements InboxHandler, OnModuleInit {
  constructor(
    private readonly registry: InboxHandlerRegistry,
    private readonly outbox: OutboxWriter,
  ) {}

  onModuleInit(): void {
    for (const type of [
      PRODUCT_UPDATED_PATTERN,
      STORE_PRODUCT_CREATED_PATTERN,
      STORE_PRODUCT_UPDATED_PATTERN,
      STORE_PRODUCT_ARCHIVED_PATTERN,
      CATEGORY_CREATED_PATTERN,
      CATEGORY_UPDATED_PATTERN,
    ])
      this.registry.register(type, this);
  }

  async validate(event: EventEnvelope): Promise<void> {
    await this.delivery(event);
  }

  async apply(manager: EntityManager, event: EventEnvelope): Promise<void> {
    const delivery = await this.delivery(event);
    await this.outbox.add(manager, {
      eventType: 'realtime.delivery.requested.v1',
      schemaVersion: 1,
      payload: { ...delivery },
    });
  }

  private async delivery(input: EventEnvelope): Promise<DeliveryRequestDto> {
    if (input.eventType === PRODUCT_UPDATED_PATTERN) return this.product(input);
    if (
      [STORE_PRODUCT_CREATED_PATTERN, STORE_PRODUCT_UPDATED_PATTERN, STORE_PRODUCT_ARCHIVED_PATTERN].includes(
        input.eventType,
      )
    )
      return this.storeProduct(input);
    if ([CATEGORY_CREATED_PATTERN, CATEGORY_UPDATED_PATTERN].includes(input.eventType)) return this.category(input);
    throw new EventContractError('Unsupported admin notification');
  }

  private async product(input: EventEnvelope): Promise<DeliveryRequestDto> {
    const event = plainToInstance(ProductUpdatedEventDto, input);
    await this.validateInput(event);
    if (event.producer !== 'product_srv' || event.schemaVersion !== 4)
      throw new EventContractError('Unsupported Product event');
    const product = plainToInstance(ProductEntity, event.payload, { excludeExtraneousValues: true });
    await this.validateInput(product);
    return {
      eventUuid: event.eventUuid,
      eventType: event.eventType,
      schemaVersion: event.schemaVersion,
      occurredAt: event.occurredAt,
      channel: 'products',
      payload: instanceToPlain(product),
    };
  }

  private async storeProduct(input: EventEnvelope): Promise<DeliveryRequestDto> {
    const event = plainToInstance(StoreProductChangedEventDto, input);
    await this.validateInput(event);
    if (event.producer !== 'store_srv') throw new EventContractError('Invalid Store event producer');
    const product = plainToInstance(
      RawStoreProductEntity,
      event.schemaVersion === 2 ? legacyStoreProduct(event.payload) : event.payload,
      { excludeExtraneousValues: true },
    );
    await this.validateInput(product);
    return {
      eventUuid: event.eventUuid,
      eventType: event.eventType,
      schemaVersion: event.schemaVersion,
      occurredAt: event.occurredAt,
      channel: 'offers',
      payload: instanceToPlain(product),
    };
  }

  private async category(input: EventEnvelope): Promise<DeliveryRequestDto> {
    const event = plainToInstance(CategoryChangedEventDto, input);
    await this.validateInput(event);
    if (event.producer !== 'store_srv' || ![2, 3].includes(event.schemaVersion))
      throw new EventContractError('Unsupported Category event');
    const category = plainToInstance(CategoryEntity, event.payload, { excludeExtraneousValues: true });
    await this.validateInput(category);
    return {
      eventUuid: event.eventUuid,
      eventType: event.eventType,
      schemaVersion: event.schemaVersion,
      occurredAt: event.occurredAt,
      channel: 'categories',
      payload: instanceToPlain(category),
    };
  }

  private async validateInput(value: object): Promise<void> {
    try {
      await validateOrReject(value, { forbidNonWhitelisted: true, whitelist: true });
    } catch {
      throw new EventContractError('Invalid admin notification');
    }
  }
}
