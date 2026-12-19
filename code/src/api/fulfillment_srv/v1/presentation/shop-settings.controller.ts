import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { CursorQueryDto } from '@sellgar/pagination';

import { AuthUuid } from '@/common/decorators/auth-uuid.decorator';

import { FulfillmentServiceClient } from '../data/fulfillment-service.client';
import { ShopCarrierSettingEntity } from '../domain/shop-carrier-setting.entity';
import { ShopCarrierSettingPageEntity } from '../domain/shop-carrier-setting-page.entity';
import { PickupPointDetailsEntity } from '../domain/pickup-point-details.entity';
import { PickupPointEntity } from '../domain/pickup-point.entity';
import { PickupPointPageEntity } from '../domain/pickup-point-page.entity';
import { ShopCarrierEntity } from '../domain/shop-carrier.entity';
import { ShopCarrierPageEntity } from '../domain/shop-carrier-page.entity';
import { ShopDeliveryOptionEntity } from '../domain/shop-delivery-option.entity';
import { ShopPickupAddressPageEntity } from '../domain/shop-pickup-address-page.entity';
import { CreatePickupPointDto } from './dto/create-pickup-point.dto';
import { SetShopCarrierDto } from './dto/set-shop-carrier.dto';
import { SetShopDeliveryOptionDto } from './dto/set-shop-delivery-option.dto';
import { ShopMethodParamsDto } from './dto/shop-method-params.dto';
import { UpdatePickupPointDto } from './dto/update-pickup-point.dto';

@Controller('v1/fulfillment/shops/:shopUuid')
export class ShopSettingsController {
  constructor(private readonly fulfillment: FulfillmentServiceClient) {}

  @Header('Cache-Control', 'no-store')
  @Get('options')
  options(@Param('shopUuid', ParseUUIDPipe) shopUuid: string, @Query() query: CursorQueryDto) {
    return this.fulfillment.requestList('fulfillment.shop.options', { ...query, shopUuid }, ShopDeliveryOptionEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Put('options/:methodCode')
  setOption(
    @Param() params: ShopMethodParamsDto,
    @Body() input: SetShopDeliveryOptionDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.shop.setOption',
      { ...input, ...params, actorUuid },
      ShopDeliveryOptionEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Get('carriers')
  carriers(@Param('shopUuid', ParseUUIDPipe) shopUuid: string, @Query() query: CursorQueryDto) {
    return this.fulfillment.request('fulfillment.shop.carriers', { ...query, shopUuid }, ShopCarrierPageEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Get('carrier-settings')
  carrierSettings(@Param('shopUuid', ParseUUIDPipe) shopUuid: string, @Query() query: CursorQueryDto) {
    return this.fulfillment.request(
      'fulfillment.shop.carrierSettings',
      { ...query, shopUuid },
      ShopCarrierSettingPageEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Get('carrier-settings/:carrierUuid')
  carrierSetting(
    @Param('shopUuid', ParseUUIDPipe) shopUuid: string,
    @Param('carrierUuid', ParseUUIDPipe) carrierUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.shop.carrierSetting',
      { shopUuid, carrierUuid },
      ShopCarrierSettingEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Put('carriers/:carrierUuid')
  setCarrier(
    @Param('shopUuid', ParseUUIDPipe) shopUuid: string,
    @Param('carrierUuid', ParseUUIDPipe) carrierUuid: string,
    @Body() input: SetShopCarrierDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.shop.setCarrier',
      { ...input, shopUuid, carrierUuid, actorUuid },
      ShopCarrierEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Get('addresses')
  addresses(@Param('shopUuid', ParseUUIDPipe) shopUuid: string, @Query() query: CursorQueryDto) {
    return this.fulfillment.request('fulfillment.shop.addresses', { ...query, shopUuid }, ShopPickupAddressPageEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Get('pickup-points')
  pickupPoints(@Param('shopUuid', ParseUUIDPipe) shopUuid: string, @Query() query: CursorQueryDto) {
    return this.fulfillment.request('fulfillment.pickupPoint.list', { ...query, shopUuid }, PickupPointPageEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Get('pickup-points/:uuid')
  pickupPoint(@Param('shopUuid', ParseUUIDPipe) shopUuid: string, @Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.fulfillment.request('fulfillment.pickupPoint.get', { shopUuid, uuid }, PickupPointDetailsEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Post('pickup-points')
  createPickupPoint(
    @Param('shopUuid', ParseUUIDPipe) shopUuid: string,
    @Body() input: CreatePickupPointDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.pickupPoint.create',
      { ...input, shopUuid, actorUuid },
      PickupPointEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Patch('pickup-points/:uuid')
  updatePickupPoint(
    @Param('shopUuid', ParseUUIDPipe) shopUuid: string,
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() input: UpdatePickupPointDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.pickupPoint.update',
      { ...input, shopUuid, uuid, actorUuid },
      PickupPointEntity,
    );
  }
}
