import { IsUUID } from 'class-validator';

import { MethodParamsDto } from './method-params.dto';

export class ShopMethodParamsDto extends MethodParamsDto {
  @IsUUID()
  shopUuid: string;
}
