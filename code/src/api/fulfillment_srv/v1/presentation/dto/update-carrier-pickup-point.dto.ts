import { IsString, Matches } from 'class-validator';

import { CreateCarrierPickupPointDto } from './create-carrier-pickup-point.dto';

export class UpdateCarrierPickupPointDto extends CreateCarrierPickupPointDto {
  @IsString()
  @Matches(/^[1-9]\d*$/)
  expectedVersion: string;
}
