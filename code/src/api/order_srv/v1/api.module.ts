import { Module } from '@nestjs/common';

import { OrderServiceClientModule } from './data/order-service-client.module';
import { OrderController } from './presentation/order.controller';

@Module({ imports: [OrderServiceClientModule], controllers: [OrderController] })
export class ApiOrderV1Module {}
