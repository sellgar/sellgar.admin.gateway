import { Expose, Type } from 'class-transformer';
import { IsArray, IsDefined, ValidateNested } from 'class-validator';
import { CartListItemEntity } from './cart-list-item.entity';
import { CartPageMetaEntity } from './cart-page-meta.entity';

export class CartListPageEntity {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CartListItemEntity)
  items: CartListItemEntity[];

  @Expose()
  @IsDefined()
  @ValidateNested()
  @Type(() => CartPageMetaEntity)
  meta: CartPageMetaEntity;
}
