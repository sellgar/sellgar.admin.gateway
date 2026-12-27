import { Expose, Transform, Type } from 'class-transformer';
import { CategoryImageDto } from './category-image.dto';
import { IsArray, ValidateNested, IsString, IsUUID, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class CategoryFieldsDto {
  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CategoryImageDto)
  images?: CategoryImageDto[];

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(256)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  code?: string;

  @Expose()
  @ValidateIf((_object, value) => value !== null)
  @IsUUID()
  parentUuid: string | null;

  @Expose()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(512)
  name: string;

  @Expose()
  @ValidateIf((_object, value) => value !== null)
  @IsString()
  description: string | null;
}
