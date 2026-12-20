import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { CursorQueryDto } from '@sellgar/pagination';

import { AuthUuid } from '@/common/decorators/auth-uuid.decorator';

import { FulfillmentServiceClient } from '../data/fulfillment-service.client';
import { PickupPointEntity } from '../domain/pickup-point.entity';
import { PickupPointPageEntity } from '../domain/pickup-point-page.entity';
import { CreatePickupPointDto } from './dto/create-pickup-point.dto';
import { UpdatePickupPointDto } from './dto/update-pickup-point.dto';

@Controller('v1/fulfillment/pickup-points')
export class PickupPointController {
  constructor(private readonly fulfillment: FulfillmentServiceClient) {}

  @Header('Cache-Control', 'no-store')
  @Get()
  list(@Query() query: CursorQueryDto) {
    return this.fulfillment.request('fulfillment.pickupPoint.list', query, PickupPointPageEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Get(':uuid')
  get(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.fulfillment.request('fulfillment.pickupPoint.get', { uuid }, PickupPointEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Post()
  create(@Body() input: CreatePickupPointDto, @AuthUuid() actorUuid: string) {
    return this.fulfillment.request('fulfillment.pickupPoint.create', { ...input, actorUuid }, PickupPointEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Patch(':uuid')
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() input: UpdatePickupPointDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request('fulfillment.pickupPoint.update', { ...input, uuid, actorUuid }, PickupPointEntity);
  }
}
