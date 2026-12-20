import { IsEnum, IsUUID } from 'class-validator';

import { DeliveryMethodCode } from '../../domain/delivery-method-code.enum';

export class ShopMethodParamsDto {
  @IsUUID()
  shopUuid: string;

  @IsEnum(DeliveryMethodCode)
  methodCode: DeliveryMethodCode;
}
