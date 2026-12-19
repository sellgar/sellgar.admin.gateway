import { Expose, Type } from 'class-transformer';
import { IsArray, IsDefined, ValidateNested } from 'class-validator';
import { CursorMetaEntity as MetaEntity } from '@sellgar/pagination';
import { ShopCarrierSettingEntity } from './shop-carrier-setting.entity';

export class ShopCarrierSettingPageEntity {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShopCarrierSettingEntity)
  items: ShopCarrierSettingEntity[];

  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => MetaEntity)
  meta: MetaEntity;
}
