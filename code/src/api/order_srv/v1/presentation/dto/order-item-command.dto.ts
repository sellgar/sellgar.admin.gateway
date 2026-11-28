import { IsInt, IsUUID, Max, Min } from 'class-validator';

export class OrderItemCommandDto {
  @IsUUID() recordUuid: string;
  @IsInt() @Min(0) @Max(2147483647) quantity: number;
}
