import { IsString, MinLength, MaxLength } from 'class-validator';

export class MethodParamsDto {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  methodCode: string;
}
