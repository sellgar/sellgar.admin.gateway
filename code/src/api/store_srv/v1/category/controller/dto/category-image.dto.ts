import { IsIn, MinLength, MaxLength, IsInt, IsOptional, IsString, IsUUID, Max, Min, ValidateIf } from 'class-validator';

import { ImageReference } from '../../../../../product_srv/v2/shared/application/image-reference';

export class CategoryImageDto extends ImageReference {
  @IsOptional() @IsUUID() imageUuid?: string;
  @IsOptional() @IsString() localId?: string;
  @IsOptional() @IsIn(['s3', 'external']) source?: 's3' | 'external';
  @ValidateIf((image: CategoryImageDto) => !image.localId)
  @IsString()
  @MinLength(1)
  @MaxLength(2048)
  path?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(256) fileName?: string;
  @IsOptional() @IsInt() @Min(0) @Max(2147483647) sortOrder?: number;
}
