import { Expose, Type } from 'class-transformer';
import { IsDefined, ValidateNested } from 'class-validator';

import { CartEntity } from './cart.entity';
import { OwnerEntity } from '../../../../identity_srv/api/owner/domain/owner.entity';

export class CartReviewEntity extends CartEntity {
  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => OwnerEntity)
  owner: OwnerEntity;
}
