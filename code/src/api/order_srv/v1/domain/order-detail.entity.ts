import { Expose, Type } from 'class-transformer';
import { IsArray, ValidateNested } from 'class-validator';

import { OrderEntity } from './order.entity';
import { OrderOperationEntity } from './order-operation.entity';

export class OrderDetailEntity extends OrderEntity {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderOperationEntity)
  operations: OrderOperationEntity[];
}
