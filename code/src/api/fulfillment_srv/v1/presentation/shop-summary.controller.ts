import { Controller, Get, Header, Query } from '@nestjs/common';

import { FulfillmentServiceClient } from '../data/fulfillment-service.client';
import { ShopReceivingSummaryEntity } from '../domain/shop-receiving-summary.entity';
import { ShopSummariesDto } from './dto/shop-summaries.dto';

@Controller('v1/fulfillment/shop-summaries')
export class ShopSummaryController {
  constructor(private readonly fulfillment: FulfillmentServiceClient) {}

  @Header('Cache-Control', 'no-store')
  @Get()
  summaries(@Query() input: ShopSummariesDto) {
    return this.fulfillment.requestList('fulfillment.shop.summaries', input, ShopReceivingSummaryEntity);
  }
}
