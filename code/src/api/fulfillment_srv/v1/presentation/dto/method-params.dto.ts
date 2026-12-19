import { IsIn } from 'class-validator';

export class MethodParamsDto {
  @IsIn(['pickup', 'shipping'])
  methodCode: 'pickup' | 'shipping';
}
