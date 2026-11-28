import { Expose, Type } from 'class-transformer';
import { IsArray, IsDefined, ValidateNested } from 'class-validator';

import { OrderEntity } from './order.entity';
import { OrderPageMetaEntity } from './order-page-meta.entity';

export class OrderPageEntity {
  @Expose() @IsArray() @ValidateNested({ each: true }) @Type(() => OrderEntity) items: OrderEntity[];
  @Expose() @IsDefined() @ValidateNested() @Type(() => OrderPageMetaEntity) meta: OrderPageMetaEntity;
}
