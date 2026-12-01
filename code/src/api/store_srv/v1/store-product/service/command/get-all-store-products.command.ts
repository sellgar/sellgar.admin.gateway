import { CursorQueryDto } from '@sellgar/pagination';
import { Expose, Transform } from 'class-transformer';
import {
  IsUUID,
  IsString,
  IsOptional,
  MaxLength,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  Min,
  Max,
  Validate,
  ValidateIf,
} from 'class-validator';

import { StoreProductStatus } from '../../store-product-status.enum';
import { StoreOfferStatus } from '../../store-offer-status.enum';
import { RangeMaximumConstraint } from './validation/range-maximum.constraint';
import { queryBoolean } from './transformer/query-boolean.transformer';
import { queryInteger } from './transformer/query-integer.transformer';

export class GetAllStoreProductsCommand extends CursorQueryDto {
  @Expose()
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(256)
  search?: string;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(['name', 'price', 'createdAt', 'updatedAt'])
  sortBy?: 'name' | 'price' | 'createdAt' | 'updatedAt';

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(['asc', 'desc'])
  sortDirection?: 'asc' | 'desc';

  @Expose()
  @IsOptional()
  @IsUUID()
  shopUuid?: string;

  @Expose()
  @IsOptional()
  @IsUUID()
  productUuid?: string;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(StoreProductStatus)
  productStatus?: StoreProductStatus;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(StoreOfferStatus)
  variantStatus?: StoreOfferStatus;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(queryBoolean)
  @IsBoolean()
  productShowing?: boolean;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(queryBoolean)
  @IsBoolean()
  variantShowing?: boolean;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(queryInteger)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  quantityMin?: number;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(queryInteger)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  @Validate(RangeMaximumConstraint, ['quantityMin'])
  quantityMax?: number;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(queryInteger)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  reservedMin?: number;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(queryInteger)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  @Validate(RangeMaximumConstraint, ['reservedMin'])
  reservedMax?: number;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(queryInteger)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  availableMin?: number;

  @Expose()
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(queryInteger)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  @Validate(RangeMaximumConstraint, ['availableMin'])
  availableMax?: number;
}
