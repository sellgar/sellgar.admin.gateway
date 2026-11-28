import { Transform } from 'class-transformer';
import { IsString, IsUUID, Length, Matches } from 'class-validator';

export class OrderCommandDto {
  @IsUUID() commandId: string;
  @IsString() @Matches(/^[1-9]\d*$/) expectedVersion: string;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 512)
  reason: string;
}
