import { IsInt, IsOptional, IsString, IsUUID, Max, Min, ValidateIf } from 'class-validator';

import { ImageReference } from '../../../../../product_srv/v2/shared/application/image-reference';

export class CategoryImageDto extends ImageReference {
  @ValidateIf((image: CategoryImageDto) => !image.localId)
  @IsUUID()
  imageUuid?: string;

  @ValidateIf((image: CategoryImageDto) => !image.imageUuid)
  @IsString()
  localId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  sortOrder?: number;
}
