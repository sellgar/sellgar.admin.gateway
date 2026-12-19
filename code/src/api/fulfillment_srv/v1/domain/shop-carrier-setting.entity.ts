import { Expose, Type } from 'class-transformer';
import { IsDefined, ValidateIf, ValidateNested } from 'class-validator';
import { CarrierEntity } from './carrier.entity';
import { ShopCarrierEntity } from './shop-carrier.entity';

export class ShopCarrierSettingEntity {
  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => CarrierEntity)
  carrier: CarrierEntity;

  @Expose()
  @ValidateIf((_, value) => value !== null)
  @IsDefined()
  @ValidateNested()
  @Type(() => ShopCarrierEntity)
  setting: ShopCarrierEntity | null;
}
