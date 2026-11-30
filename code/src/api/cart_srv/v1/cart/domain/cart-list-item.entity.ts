import { Expose, Type } from 'class-transformer';
import { IsDefined, ValidateNested } from 'class-validator';
import { CartSummaryEntity } from './cart-summary.entity';
import { OwnerEntity } from '../../../../identity_srv/api/owner/domain/owner.entity';

export class CartListItemEntity extends CartSummaryEntity {
  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => OwnerEntity)
  owner: OwnerEntity;
}
