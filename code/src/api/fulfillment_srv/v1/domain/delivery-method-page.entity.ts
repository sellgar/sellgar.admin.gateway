import { Expose, Type } from 'class-transformer';
import { IsArray, IsDefined, ValidateNested } from 'class-validator';
import { CursorMetaEntity } from '@sellgar/pagination';

import { DeliveryMethodEntity } from './delivery-method.entity';

export class DeliveryMethodPageEntity {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DeliveryMethodEntity)
  items: DeliveryMethodEntity[];

  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => CursorMetaEntity)
  meta: CursorMetaEntity;
}
