import { Expose, Type } from 'class-transformer';
import { IsArray, IsDefined, ValidateNested } from 'class-validator';
import { CursorMetaEntity } from '@sellgar/pagination';

import { ShopMethodSettingEntity } from './shop-method-setting.entity';

export class ShopMethodSettingPageEntity {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShopMethodSettingEntity)
  items: ShopMethodSettingEntity[];

  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => CursorMetaEntity)
  meta: CursorMetaEntity;
}
