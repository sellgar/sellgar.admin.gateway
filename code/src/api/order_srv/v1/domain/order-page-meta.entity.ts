import { Expose } from 'class-transformer';
import { IsString, ValidateIf } from 'class-validator';

export class OrderPageMetaEntity {
  @Expose() @ValidateIf((_object, value) => value !== null) @IsString() nextToken: string | null;
}
