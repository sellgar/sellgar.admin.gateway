import { Expose } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsString, Matches } from 'class-validator';

export class DeliveryMethodEntity {
  @Expose()
  @IsIn(['pickup', 'shipping'])
  code: 'pickup' | 'shipping';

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
