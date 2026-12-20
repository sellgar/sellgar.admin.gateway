import { Module } from '@nestjs/common';

import { FulfillmentServiceClientModule } from './data/fulfillment-service-client.module';
import { PickupPointController } from './presentation/pickup-point.controller';
import { CatalogController } from './presentation/catalog.controller';
import { ShopSummaryController } from './presentation/shop-summary.controller';
import { ShopSettingsController } from './presentation/shop-settings.controller';

@Module({
  imports: [FulfillmentServiceClientModule],
  controllers: [CatalogController, PickupPointController, ShopSettingsController, ShopSummaryController],
})
export class ApiFulfillmentV1Module {}
