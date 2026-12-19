import { Expose } from 'class-transformer';
import { IsBoolean, IsDateString, IsString, IsUUID, Matches } from 'class-validator';

export class CarrierEntity {
  @Expose()
  @IsUUID()
  uuid: string;

  @Expose()
  @IsString()
  code: string;

  @Expose()
  @IsString()
  name: string;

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
