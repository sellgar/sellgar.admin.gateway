import { Expose, Type } from 'class-transformer';
import { IsArray, IsDefined, ValidateNested } from 'class-validator';
import { CursorMetaEntity } from '@sellgar/pagination';

import { ShopPickupAddressEntity } from './shop-pickup-address.entity';

export class ShopPickupAddressPageEntity {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShopPickupAddressEntity)
  items: ShopPickupAddressEntity[];

  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => CursorMetaEntity)
  meta: CursorMetaEntity;
}
