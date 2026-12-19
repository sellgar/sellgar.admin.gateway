import { Transform } from 'class-transformer';
import { IsBoolean, IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { CommandDto } from './command.dto';

export class UpdateDeliveryMethodDto extends CommandDto {
  @IsString()
  @Matches(/^[1-9]\d*$/)
  expectedVersion: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(256)
  name: string;

  @IsBoolean()
  enabled: boolean;
}
