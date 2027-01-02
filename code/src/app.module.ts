import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseOptions } from './database.options';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './api/health/health.module';
import { HttpModule } from '@nestjs/axios';

import { ApiProductV2Module } from '@/api/product_srv/v2/api.module';
import { ApiShopV1Module } from '@/api/shop_srv/v1/api.module';
import { ApiStoreV1Module } from '@/api/store_srv/v1/api.module';
import { ApiFileV1Module } from '@/api/file_srv/v1/api.module';
import { ApiFulfillmentV1Module } from '@/api/fulfillment_srv/v1/api.module';
import { ApiOrderV1Module } from '@/api/order_srv/v1/api.module';
import { ApiCartV1Module } from '@/api/cart_srv/v1/api.module';
import { RealtimeModule } from '@/api/realtime/realtime.module';

import { IdentitySrvModule } from '@/api/identity_srv/identity-srv.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: () => databaseOptions(process.env) }),
    HealthModule,
    IdentitySrvModule,
    ApiProductV2Module,
    ApiShopV1Module,
    ApiStoreV1Module,
    ApiFileV1Module,
    ApiCartV1Module,
    ApiOrderV1Module,
    ApiFulfillmentV1Module,
    RealtimeModule,

    HttpModule.register({
      global: true,
    }),
    ConfigModule.forRoot({
      envFilePath: ['gateways/admin/.env', './.env'],
      cache: true,
      isGlobal: true,
    }),
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
