import { Expose } from 'class-transformer';
import { IsIn, IsEnum, IsInt, IsOptional, IsString, IsUUID } from 'class-validator';

import { PropertyOptionExtraKind } from './property-option-extra-kind.enum';
import { PropertyOptionTextDisplay } from './property-option-text-display.enum';

export class PropertyOptionExtraEntity {
  @Expose()
  @IsEnum(PropertyOptionExtraKind)
  type: PropertyOptionExtraKind;

  @Expose()
  @IsInt()
  sortOrder: number;

  @Expose()
  @IsOptional()
  @IsEnum(PropertyOptionTextDisplay)
  textDisplay: PropertyOptionTextDisplay | null;

  @Expose()
  @IsOptional()
  @IsString()
  valueText: string | null;

  @Expose()
  @IsOptional()
  @IsString()
  valueColor: string | null;

  @Expose()
  @IsOptional()
  @IsString()
  imagePath: string | null;

  @Expose() @IsOptional() @IsIn(['s3', 'external']) imageSource: 's3' | 'external' | null;
}
