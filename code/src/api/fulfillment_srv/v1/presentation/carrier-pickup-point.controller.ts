import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { CursorQueryDto } from '@sellgar/pagination';

import { AuthUuid } from '@/common/decorators/auth-uuid.decorator';

import { FulfillmentServiceClient } from '../data/fulfillment-service.client';
import { CarrierPickupPointEntity } from '../domain/carrier-pickup-point.entity';
import { CarrierPickupPointPageEntity } from '../domain/carrier-pickup-point-page.entity';
import { CreateCarrierPickupPointDto } from './dto/create-carrier-pickup-point.dto';
import { UpdateCarrierPickupPointDto } from './dto/update-carrier-pickup-point.dto';

@Controller('v1/fulfillment/carriers/:carrierUuid/pickup-points')
export class CarrierPickupPointController {
  constructor(private readonly fulfillment: FulfillmentServiceClient) {}

  @Header('Cache-Control', 'no-store')
  @Get()
  list(@Param('carrierUuid', ParseUUIDPipe) carrierUuid: string, @Query() query: CursorQueryDto) {
    return this.fulfillment.request(
      'fulfillment.carrierPickupPoint.list',
      { ...query, carrierUuid },
      CarrierPickupPointPageEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Get(':uuid')
  get(@Param('carrierUuid', ParseUUIDPipe) carrierUuid: string, @Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.fulfillment.request(
      'fulfillment.carrierPickupPoint.get',
      { carrierUuid, uuid },
      CarrierPickupPointEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Post()
  create(
    @Param('carrierUuid', ParseUUIDPipe) carrierUuid: string,
    @Body() input: CreateCarrierPickupPointDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.carrierPickupPoint.create',
      { ...input, carrierUuid, actorUuid },
      CarrierPickupPointEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Patch(':uuid')
  update(
    @Param('carrierUuid', ParseUUIDPipe) carrierUuid: string,
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() input: UpdateCarrierPickupPointDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.carrierPickupPoint.update',
      { ...input, carrierUuid, uuid, actorUuid },
      CarrierPickupPointEntity,
    );
  }
}
