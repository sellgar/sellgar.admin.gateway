import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Put, Query } from '@nestjs/common';
import { CursorQueryDto } from '@sellgar/pagination';

import { AuthUuid } from '@/common/decorators/auth-uuid.decorator';

import { FulfillmentServiceClient } from '../data/fulfillment-service.client';
import { ShopDeliveryOptionEntity } from '../domain/shop-delivery-option.entity';
import { ShopMethodSettingEntity } from '../domain/shop-method-setting.entity';
import { ShopMethodSettingPageEntity } from '../domain/shop-method-setting-page.entity';
import { ShopPickupPointEntity } from '../domain/shop-pickup-point.entity';
import { ShopPickupPointSettingEntity } from '../domain/shop-pickup-point-setting.entity';
import { ShopPickupPointSettingPageEntity } from '../domain/shop-pickup-point-setting-page.entity';
import { ShopSettingsResultEntity } from '../domain/shop-settings-result.entity';
import { SaveShopSettingsDto } from './dto/save-shop-settings.dto';
import { SetShopDeliveryOptionDto } from './dto/set-shop-delivery-option.dto';
import { SetShopPickupPointDto } from './dto/set-shop-pickup-point.dto';
import { ShopMethodParamsDto } from './dto/shop-method-params.dto';

@Controller('v1/fulfillment/shops/:shopUuid')
export class ShopSettingsController {
  constructor(private readonly fulfillment: FulfillmentServiceClient) {}

  @Header('Cache-Control', 'no-store')
  @Put('settings')
  save(
    @Param('shopUuid', ParseUUIDPipe) shopUuid: string,
    @Body() input: SaveShopSettingsDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.shop.saveSettings',
      { ...input, shopUuid, actorUuid },
      ShopSettingsResultEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Get('method-settings')
  methodSettings(@Param('shopUuid', ParseUUIDPipe) shopUuid: string, @Query() query: CursorQueryDto) {
    return this.fulfillment.request(
      'fulfillment.shop.methodSettings',
      { ...query, shopUuid },
      ShopMethodSettingPageEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Get('method-settings/:methodCode')
  methodSetting(@Param() params: ShopMethodParamsDto) {
    return this.fulfillment.request('fulfillment.shop.methodSetting', params, ShopMethodSettingEntity);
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
  @Get('pickup-point-settings')
  pickupPointSettings(@Param('shopUuid', ParseUUIDPipe) shopUuid: string, @Query() query: CursorQueryDto) {
    return this.fulfillment.request(
      'fulfillment.shop.pickupPointSettings',
      { ...query, shopUuid },
      ShopPickupPointSettingPageEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Get('pickup-point-settings/:uuid')
  pickupPointSetting(
    @Param('shopUuid', ParseUUIDPipe) shopUuid: string,
    @Param('uuid', ParseUUIDPipe) pickupPointUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.shop.pickupPointSetting',
      { shopUuid, pickupPointUuid },
      ShopPickupPointSettingEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Put('pickup-points/:uuid')
  setPickupPoint(
    @Param('shopUuid', ParseUUIDPipe) shopUuid: string,
    @Param('uuid', ParseUUIDPipe) pickupPointUuid: string,
    @Body() input: SetShopPickupPointDto,
    @AuthUuid() actorUuid: string,
  ) {
    return this.fulfillment.request(
      'fulfillment.shop.setPickupPoint',
      { ...input, shopUuid, pickupPointUuid, actorUuid },
      ShopPickupPointEntity,
    );
  }
}
