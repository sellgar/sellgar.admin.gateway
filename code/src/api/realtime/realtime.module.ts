import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

import { RealtimeHandler } from './controller/realtime.handler';
import { MessagingModule } from '@sellgar/outbox';
import { REALTIME_EVENT_SERVICE } from './realtime.constants';

@Module({
  imports: [
    ClientsModule.registerAsync({
      isGlobal: true,
      clients: [
        {
          name: REALTIME_EVENT_SERVICE,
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
              wildcards: true,
              persistent: true,
              queue: '',
              queueOptions: {
                durable: false,
                autoDelete: true,
              },
              exchange: config.get<string>('AMQP_EVENTS_EXCHANGE', 'event.exchange'),
              exchangeType: 'topic',
            },
          }),
        },
      ],
    }),
    MessagingModule.forRoot({ producer: 'admin_gw', eventClientToken: REALTIME_EVENT_SERVICE }),
  ],
  providers: [RealtimeHandler],
})
export class RealtimeModule {}
