import { Expose } from 'class-transformer';
import { IsBoolean, IsDateString, IsString, IsUUID, Matches, ValidateIf } from 'class-validator';

export class PickupPointEntity {
  @Expose()
  @IsUUID()
  uuid: string;

  @Expose()
  @IsUUID()
  shopUuid: string;

  @Expose()
  @IsUUID()
  addressUuid: string;

  @Expose()
  @IsString()
  name: string;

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
