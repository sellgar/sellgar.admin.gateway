import { Expose } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsString, IsUUID, Matches, Min } from 'class-validator';

export class ShopDeliveryOptionEntity {
  @Expose()
  @IsUUID()
  uuid: string;

  @Expose()
  @IsUUID()
  shopUuid: string;

  @Expose()
  @IsIn(['pickup', 'shipping'])
  methodCode: 'pickup' | 'shipping';

  @Expose()
  @IsString()
  name: string;

  @Expose()
  @IsBoolean()
  enabled: boolean;

  @Expose()
  @IsInt()
  @Min(0)
  sortOrder: number;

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
