import { Expose } from 'class-transformer';
import { IsBoolean, IsIn, IsString, IsUUID, Matches, ValidateIf } from 'class-validator';

export class ShopPickupAddressEntity {
  @Expose()
  @IsUUID()
  uuid: string;

  @Expose()
  @IsUUID()
  shopUuid: string;

  @Expose()
  @IsIn(['claims', 'returns', 'pickup'])
  type: 'claims' | 'returns' | 'pickup';

  @Expose()
  @IsString()
  address: string;

  @Expose()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  comment: string | null;

  @Expose()
  @IsBoolean()
  present: boolean;

  @Expose()
  @IsString()
  @Matches(/^[1-9]\d*$/)
  sourceVersion: string;
}
