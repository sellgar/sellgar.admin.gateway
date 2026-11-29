import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

import { OrderServiceClient } from '../data/order-service.client';
import { OrderPageEntity } from '../domain/order-page.entity';
import { OrderDetailEntity } from '../domain/order-detail.entity';
import { OrderQueryDto } from './dto/order-query.dto';
import { OrderCommandDto } from './dto/order-command.dto';
import { OrderItemsCommandDto } from './dto/order-items-command.dto';

@Controller('v1/orders')
export class OrderController {
  constructor(private readonly orders: OrderServiceClient) {}

  @Header('Cache-Control', 'no-store')
  @Get()
  getAll(@Query() query: OrderQueryDto) {
    return this.orders.request('order.admin.getAll', query, OrderPageEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Get(':uuid')
  getByUuid(@Param('uuid', ParseUUIDPipe) orderUuid: string) {
    return this.orders.request('order.admin.getByUuid', { orderUuid }, OrderDetailEntity);
  }

  @Header('Cache-Control', 'no-store')
  @Post(':uuid/adjust')
  adjust(
    @Param('uuid', ParseUUIDPipe) orderUuid: string,
    @Body() input: OrderItemsCommandDto,
    @Req() request: Request & { user?: { uuid: string } },
  ) {
    if (!request.user?.uuid) throw new UnauthorizedException();
    return this.orders.request(
      'order.admin.adjust',
      { ...input, orderUuid, actorUuid: request.user.uuid },
      OrderDetailEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Post(':uuid/reduce')
  reduce(
    @Param('uuid', ParseUUIDPipe) orderUuid: string,
    @Body() input: OrderItemsCommandDto,
    @Req() request: Request & { user?: { uuid: string } },
  ) {
    if (!request.user?.uuid) throw new UnauthorizedException();
    return this.orders.request(
      'order.admin.reduce',
      { ...input, orderUuid, actorUuid: request.user.uuid },
      OrderDetailEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Post(':uuid/cancel')
  cancel(
    @Param('uuid', ParseUUIDPipe) orderUuid: string,
    @Body() input: OrderCommandDto,
    @Req() request: Request & { user?: { uuid: string } },
  ) {
    if (!request.user?.uuid) throw new UnauthorizedException();
    return this.orders.request(
      'order.admin.cancel',
      { ...input, orderUuid, actorUuid: request.user.uuid },
      OrderDetailEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Post(':uuid/fulfill')
  fulfill(
    @Param('uuid', ParseUUIDPipe) orderUuid: string,
    @Body() input: OrderItemsCommandDto,
    @Req() request: Request & { user?: { uuid: string } },
  ) {
    if (!request.user?.uuid) throw new UnauthorizedException();
    return this.orders.request(
      'order.admin.fulfill',
      { ...input, orderUuid, actorUuid: request.user.uuid },
      OrderDetailEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Post(':uuid/return')
  return(
    @Param('uuid', ParseUUIDPipe) orderUuid: string,
    @Body() input: OrderItemsCommandDto,
    @Req() request: Request & { user?: { uuid: string } },
  ) {
    if (!request.user?.uuid) throw new UnauthorizedException();
    return this.orders.request(
      'order.admin.return',
      { ...input, orderUuid, actorUuid: request.user.uuid },
      OrderDetailEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Post(':uuid/restock')
  restock(
    @Param('uuid', ParseUUIDPipe) orderUuid: string,
    @Body() input: OrderItemsCommandDto,
    @Req() request: Request & { user?: { uuid: string } },
  ) {
    if (!request.user?.uuid) throw new UnauthorizedException();
    return this.orders.request(
      'order.admin.restock',
      { ...input, orderUuid, actorUuid: request.user.uuid },
      OrderDetailEntity,
    );
  }

  @Header('Cache-Control', 'no-store')
  @Post(':uuid/refund')
  refund(
    @Param('uuid', ParseUUIDPipe) orderUuid: string,
    @Body() input: OrderCommandDto,
    @Req() request: Request & { user?: { uuid: string } },
  ) {
    if (!request.user?.uuid) throw new UnauthorizedException();
    return this.orders.request(
      'order.admin.refund',
      { ...input, orderUuid, actorUuid: request.user.uuid },
      OrderDetailEntity,
    );
  }
}
