import { Expose, Type } from 'class-transformer';
import { IsArray, IsDefined, ValidateNested } from 'class-validator';
import { CursorMetaEntity } from '@sellgar/pagination';

import { ShopCarrierEntity } from './shop-carrier.entity';

export class ShopCarrierPageEntity {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShopCarrierEntity)
  items: ShopCarrierEntity[];

  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => CursorMetaEntity)
  meta: CursorMetaEntity;
}
