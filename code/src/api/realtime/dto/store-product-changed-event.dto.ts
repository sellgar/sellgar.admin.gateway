import { IsIn, IsInt, IsISO8601, IsObject, IsString, IsUUID } from 'class-validator';

export class StoreProductChangedEventDto {
  @IsUUID()
  eventUuid: string;

  @IsIn(['store.product.created', 'store.product.updated', 'store.product.archived'])
  eventType: 'store.product.created' | 'store.product.updated' | 'store.product.archived';

  @IsInt()
  @IsIn([2, 3])
  schemaVersion: number;

  @IsString()
  producer: string;

  @IsISO8601()
  occurredAt: string;

  @IsObject()
  payload: Record<string, unknown>;
}
