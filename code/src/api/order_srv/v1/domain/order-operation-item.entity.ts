import { Expose } from 'class-transformer';
import { IsInt, IsUUID, Min } from 'class-validator';

export class OrderOperationItemEntity {
  @Expose() @IsUUID() recordUuid: string;
  @Expose() @IsInt() @Min(0) quantity: number;
}
