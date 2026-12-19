import { BadGatewayException, GatewayTimeoutException, Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ClassConstructor, plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';

import { FULFILLMENT_COMMAND_SERVICE } from './fulfillment-service.constants';

@Injectable()
export class FulfillmentServiceClient {
  constructor(@Inject(FULFILLMENT_COMMAND_SERVICE) private readonly client: ClientProxy) {}

  async request<T extends object>(command: string, payload: object, ResultType: ClassConstructor<T>): Promise<T> {
    return this.decode(await this.send(command, payload), ResultType);
  }

  async requestList<T extends object>(command: string, payload: object, ResultType: ClassConstructor<T>): Promise<T[]> {
    const result = await this.send(command, payload);
    if (!Array.isArray(result)) throw new BadGatewayException('Invalid Fulfillment service response');
    return Promise.all(result.map((item) => this.decode(item, ResultType)));
  }

  private async send(command: string, payload: object): Promise<unknown> {
    try {
      return await firstValueFrom(this.client.send({ cmd: command }, payload).pipe(timeout(5000)));
    } catch (error) {
      if (error instanceof TimeoutError) throw new GatewayTimeoutException('Fulfillment service did not respond');
      throw error;
    }
  }

  private async decode<T extends object>(value: unknown, ResultType: ClassConstructor<T>): Promise<T> {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new BadGatewayException('Invalid Fulfillment service response');
    const entity = plainToInstance(ResultType, value, { excludeExtraneousValues: true });
    if ((await validate(entity)).length) throw new BadGatewayException('Invalid Fulfillment service response');
    return entity;
  }
}
