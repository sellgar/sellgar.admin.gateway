import { Expose } from 'class-transformer';
import { IsBoolean, IsDateString, IsString, IsUUID, Matches } from 'class-validator';

export class ShopPickupPointEntity {
  @Expose()
  @IsUUID()
  uuid: string;

  @Expose()
  @IsUUID()
  shopUuid: string;

  @Expose()
  @IsUUID()
  pickupPointUuid: string;

  @Expose()
  @IsBoolean()
  enabled: boolean;

  @Expose()
  @IsString()
  @Matches(/^[1-9]\d*$/)
  version: string;

  @Expose()
  @IsDateString()
  createdAt: string;

  @Expose()
  @IsDateString()
  updatedAt: string;
}
