import { Module } from '@nestjs/common';

import { FulfillmentServiceClientModule } from './data/fulfillment-service-client.module';
import { CarrierPickupPointController } from './presentation/carrier-pickup-point.controller';
import { CatalogController } from './presentation/catalog.controller';
import { ShopSettingsController } from './presentation/shop-settings.controller';

@Module({
  imports: [FulfillmentServiceClientModule],
  controllers: [CatalogController, CarrierPickupPointController, ShopSettingsController],
})
export class ApiFulfillmentV1Module {}
