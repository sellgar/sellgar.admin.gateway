import { Expose } from 'class-transformer';
import { IsEnum, IsString, MinLength } from 'class-validator';

import { DeliveryMethodCode } from './delivery-method-code.enum';

export class DeliveryMethodEntity {
  @Expose() @IsEnum(DeliveryMethodCode) code: DeliveryMethodCode;
  @Expose() @IsString() @MinLength(1) name: string;
}
