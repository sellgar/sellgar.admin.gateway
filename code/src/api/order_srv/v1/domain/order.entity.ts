import { Expose, Type } from 'class-transformer';
import {
  Equals,
  IsDateString,
  IsDefined,
  IsEmail,
  IsIn,
  IsPhoneNumber,
  IsString,
  IsUUID,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

import { OwnerEntity } from '../../../identity_srv/api/owner/domain/owner.entity';

import { OrderManagementEntity } from './order-management.entity';
import { OrderSnapshotEntity } from './order-snapshot.entity';

export class OrderEntity {
  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => OwnerEntity)
  owner: OwnerEntity;

  @Expose()
  @IsUUID()
  uuid: string;

  @Expose()
  @IsString()
  @Matches(/^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{4}-[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{4}$/)
  externalUuid: string;

  @Expose()
  @IsString()
  @Matches(/^[1-9]\d*$/)
  version: string;
  @Expose()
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
  status: string;
  @Expose()
  @Equals(1)
  snapshotVersion: number;
  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => OrderSnapshotEntity)
  snapshot: OrderSnapshotEntity;
  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => OrderManagementEntity)
  management: OrderManagementEntity;
  @Expose()
  @ValidateIf((_object, value) => value !== null)
  @IsEmail()
  email: string | null;
  @Expose()
  @ValidateIf((_object, value) => value !== null)
  @IsPhoneNumber()
  phone: string | null;
  @Expose()
  @ValidateIf((_object, value) => value !== null)
  @IsUUID()
  paymentUuid: string | null;
  @Expose()
  @ValidateIf((_object, value) => value !== null)
  @IsString()
  paymentProvider: string | null;
  @Expose()
  @ValidateIf((_object, value) => value !== null)
  @IsDateString()
  paymentDueAt: string | null;
  @Expose()
  @ValidateIf((_object, value) => value !== null)
  @IsString()
  failureCode: string | null;
  @Expose()
  @IsDateString()
  createdAt: string;
  @Expose()
  @IsDateString()
  updatedAt: string;
}
