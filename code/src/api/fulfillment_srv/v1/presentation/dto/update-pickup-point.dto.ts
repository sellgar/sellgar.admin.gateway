import { IsString, Matches } from 'class-validator';

import { CreatePickupPointDto } from './create-pickup-point.dto';

export class UpdatePickupPointDto extends CreatePickupPointDto {
  @IsString()
  @Matches(/^[1-9]\d*$/)
  expectedVersion: string;
}
