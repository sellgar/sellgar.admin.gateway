import { Body, Controller, Get, Header, Param, Patch, Post, Query } from '@nestjs/common';
import { CursorQueryDto } from '@sellgar/pagination';

import { AuthUuid } from '@/common/decorators/auth-uuid.decorator';

import { FulfillmentServiceClient } from '../data/fulfillment-service.client';
import { DeliveryMethodEntity } from '../domain/delivery-method.entity';
import { DeliveryMethodPageEntity } from '../domain/delivery-method-page.entity';
import { CreateDeliveryMethodDto } from './dto/create-delivery-method.dto';
import { MethodParamsDto } from './dto/method-params.dto';
import { UpdateDeliveryMethodDto } from './dto/update-delivery-method.dto';

@Controller('v1/fulfillment/methods')
export class CatalogController {
  constructor(private readonly fulfillment: FulfillmentServiceClient) {}

  @Header('Cache-Control', 'no-store')
  @Get()
  methods(@Query() query: CursorQueryDto) {
    return this.fulfillment.request('fulfillment.deliveryMethod.list', query, DeliveryMethodPageEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Get(':methodCode')
  method(@Param() params: MethodParamsDto) {
    return this.fulfillment.request(
      'fulfillment.deliveryMethod.get',
      { code: params.methodCode },
      DeliveryMethodEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Post()
  create(@Body() input: CreateDeliveryMethodDto, @AuthUuid() actorUuid: string) {
    return this.fulfillment.request('fulfillment.deliveryMethod.create', { ...input, actorUuid }, DeliveryMethodEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Patch(':methodCode')
  update(@Param() params: MethodParamsDto, @Body() input: UpdateDeliveryMethodDto, @AuthUuid() actorUuid: string) {
    return this.fulfillment.request(
      'fulfillment.deliveryMethod.update',
      { ...input, code: params.methodCode, actorUuid },
      DeliveryMethodEntity,
    );
  }
}
