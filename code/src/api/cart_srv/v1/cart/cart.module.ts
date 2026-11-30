import { Module } from '@nestjs/common';

import { CartService } from './application/cart.service';
import { CartController } from './presentation/cart.controller';
import { OwnerModule } from '../../../identity_srv/api/owner/owner.module';

@Module({ imports: [OwnerModule], controllers: [CartController], providers: [CartService] })
export class CartModule {}
