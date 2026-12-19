import { Expose, Type } from 'class-transformer';
import { IsArray, IsDefined, ValidateNested } from 'class-validator';
import { CursorMetaEntity } from '@sellgar/pagination';

import { CarrierPickupPointEntity } from './carrier-pickup-point.entity';

export class CarrierPickupPointPageEntity {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CarrierPickupPointEntity)
  items: CarrierPickupPointEntity[];

  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => CursorMetaEntity)
  meta: CursorMetaEntity;
}
