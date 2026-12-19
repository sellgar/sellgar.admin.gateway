import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { CursorQueryDto } from '@sellgar/pagination';

import { AuthUuid } from '@/common/decorators/auth-uuid.decorator';

import { FulfillmentServiceClient } from '../data/fulfillment-service.client';
import { CarrierEntity } from '../domain/carrier.entity';
import { CarrierPageEntity } from '../domain/carrier-page.entity';
import { DeliveryMethodEntity } from '../domain/delivery-method.entity';
import { CreateCarrierDto } from './dto/create-carrier.dto';
import { MethodParamsDto } from './dto/method-params.dto';
import { UpdateCarrierDto } from './dto/update-carrier.dto';
import { UpdateDeliveryMethodDto } from './dto/update-delivery-method.dto';

@Controller('v1/fulfillment')
export class CatalogController {
  constructor(private readonly fulfillment: FulfillmentServiceClient) {}

  @Header('Cache-Control', 'no-store')
  @Get('methods')
  methods() {
    return this.fulfillment.requestList('fulfillment.deliveryMethod.list', {}, DeliveryMethodEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Patch('methods/:methodCode')
  updateMethod(
    @Param() params: MethodParamsDto,
    @Body() input: UpdateDeliveryMethodDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.deliveryMethod.update',
      { ...input, code: params.methodCode, actorUuid },
      DeliveryMethodEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Get('carriers')
  carriers(@Query() query: CursorQueryDto) {
    return this.fulfillment.request('fulfillment.carrier.list', query, CarrierPageEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Get('carriers/:uuid')
  carrier(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.fulfillment.request('fulfillment.carrier.get', { uuid }, CarrierEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Post('carriers')
  createCarrier(@Body() input: CreateCarrierDto, @AuthUuid() actorUuid: string) {
    return this.fulfillment.request('fulfillment.carrier.create', { ...input, actorUuid }, CarrierEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Patch('carriers/:uuid')
  updateCarrier(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() input: UpdateCarrierDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request('fulfillment.carrier.update', { ...input, uuid, actorUuid }, CarrierEntity);
  }
}
