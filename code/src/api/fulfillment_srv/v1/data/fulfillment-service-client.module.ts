import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

import { FulfillmentServiceClient } from './fulfillment-service.client';
import { FULFILLMENT_COMMAND_SERVICE } from './fulfillment-service.constants';

@Module({
  imports: [
    ClientsModule.registerAsync({
      clients: [
        {
          name: FULFILLMENT_COMMAND_SERVICE,
          imports: [ConfigModule],
          inject: [ConfigService],
          useFactory: (config: ConfigService) => ({
            transport: Transport.RMQ,
            options: {
              urls: [
                {
                  port: config.getOrThrow<number>('AMQP_PORT'),
                  hostname: config.getOrThrow<string>('AMQP_HOSTNAME'),
                  username: config.getOrThrow<string>('AMQP_USERNAME'),
                  password: config.getOrThrow<string>('AMQP_PASSWORD'),
                },
              ],
              persistent: true,
              queue: config.getOrThrow<string>('AMQP_FULFILLMENT_SRV_COMMAND_QUEUE'),
              queueOptions: { durable: true },
            },
          }),
        },
      ],
    }),
  ],
  providers: [FulfillmentServiceClient],
  exports: [FulfillmentServiceClient],
})
export class FulfillmentServiceClientModule {}
