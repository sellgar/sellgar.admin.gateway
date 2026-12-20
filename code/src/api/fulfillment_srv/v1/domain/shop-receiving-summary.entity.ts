import { Expose } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsString, IsUUID, Min } from 'class-validator';

export class ShopReceivingSummaryEntity {
  @Expose()
  @IsUUID()
  shopUuid: string;

  @Expose()
  @IsBoolean()
  ready: boolean;

  @Expose()
  @IsInt()
  @Min(0)
  methodCount: number;

  @Expose()
  @IsArray()
  @ArrayMaxSize(3)
  @IsString({ each: true })
  methodNames: string[];

  @Expose()
  @IsInt()
  @Min(0)
  pointCount: number;

  @Expose()
  @IsArray()
  @ArrayMaxSize(3)
  @IsString({ each: true })
  pointNames: string[];
}
