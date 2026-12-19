import { Expose } from 'class-transformer';
import { IsBoolean, IsDateString, IsString, IsUUID, Matches, ValidateIf } from 'class-validator';

export class CarrierPickupPointEntity {
  @Expose()
  @IsUUID()
  uuid: string;

  @Expose()
  @IsUUID()
  carrierUuid: string;

  @Expose()
  @IsString()
  code: string;

  @Expose()
  @IsString()
  name: string;

  @Expose()
  @IsString()
  address: string;

  @Expose()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  instructions: string | null;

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
