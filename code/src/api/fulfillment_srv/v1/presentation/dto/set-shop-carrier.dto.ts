import { IsBoolean, IsString, Matches } from 'class-validator';

import { CommandDto } from './command.dto';

export class SetShopCarrierDto extends CommandDto {
  @IsString()
  @Matches(/^(0|[1-9]\d*)$/)
  expectedVersion: string;

  @IsBoolean()
  enabled: boolean;
}
