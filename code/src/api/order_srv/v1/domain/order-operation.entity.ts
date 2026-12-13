import { Expose, Type } from 'class-transformer';
import {
  IsArray,
  IsDefined,
  IsDateString,
  IsIn,
  IsString,
  IsUUID,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

import { OwnerEntity } from '../../../identity_srv/api/owner/domain/owner.entity';

import { OrderOperationItemEntity } from './order-operation-item.entity';

export class OrderOperationEntity {
  @Expose() @IsUUID() uuid: string;
  @Expose() @IsIn(['adjust', 'reduce', 'cancel', 'fulfill', 'return', 'restock', 'refund']) kind: string;
  @Expose() @IsIn(['processing', 'completed', 'failed']) status: string;
  @Expose() @IsUUID() actorUuid: string;
  @Expose() @IsDefined() @ValidateNested() @Type(() => OwnerEntity) actor: OwnerEntity;
  @Expose() @IsIn(['staff', 'customer']) actorType: 'staff' | 'customer';
  @Expose() @IsString() reason: string;
  @Expose() @Matches(/^\d+\.\d{2}$/) amount: string;
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderOperationItemEntity)
  items: OrderOperationItemEntity[];
  @Expose() @IsDateString() createdAt: string;
  @Expose() @IsDateString() updatedAt: string;
  @Expose() @ValidateIf((_object, value) => value !== null) @IsString() failureCode: string | null;
}
