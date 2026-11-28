import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, ValidateNested } from 'class-validator';

import { OrderCommandDto } from './order-command.dto';
import { OrderItemCommandDto } from './order-item-command.dto';

export class OrderItemsCommandDto extends OrderCommandDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => OrderItemCommandDto)
  items: OrderItemCommandDto[];
}
