import { Expose, Type } from 'class-transformer';
import { IsDefined, ValidateIf, ValidateNested } from 'class-validator';

import { PickupPointEntity } from './pickup-point.entity';
import { ShopPickupPointEntity } from './shop-pickup-point.entity';

export class ShopPickupPointSettingEntity {
  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => PickupPointEntity)
  point: PickupPointEntity;

  @Expose()
  @ValidateIf((_, value) => value !== null)
  @IsDefined()
  @ValidateNested()
  @Type(() => ShopPickupPointEntity)
  setting: ShopPickupPointEntity | null;
}
