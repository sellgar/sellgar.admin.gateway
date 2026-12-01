import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { CursorQueryDto } from '@sellgar/pagination';

export class OrderQueryDto extends CursorQueryDto {
  @IsOptional() @IsUUID() shopUuid?: string;
  @IsOptional()
  @IsIn([
    'draft',
    'confirming',
    'rejecting',
    'rejected',
    'ready',
    'processing',
    'paid',
    'expiring',
    'expired',
    'cancelled',
    'completed',
    'partially_returned',
    'returned',
  ])
  status?: string;
  @IsOptional() @IsString() @MaxLength(256) search?: string;
}
