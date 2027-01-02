import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe, Logger } from '@nestjs/common';
import { InboxHandlerRegistry, InboxReceiver, InboxRmqServer } from '@sellgar/outbox';
import cookieParser from 'cookie-parser';

import { AllExceptionsFilter } from './common/exceptions/all-exception.filter';

import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger();

  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  const config = app.get(ConfigService);

  app.use(cookieParser());

  app.enableCors({
    credentials: true,
    origin: config
      .getOrThrow<string>('ORIGINS')
      .split(';')
      .map((origin) => origin.trim())
      .filter(Boolean),
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter());

  app.connectMicroservice({
    strategy: new InboxRmqServer(
      {
        urls: [
          {
            hostname: config.getOrThrow<string>('AMQP_HOSTNAME'),
            port: config.getOrThrow<number>('AMQP_PORT'),
            username: config.getOrThrow<string>('AMQP_USERNAME'),
            password: config.getOrThrow<string>('AMQP_PASSWORD'),
          },
        ],
        queue: config.getOrThrow<string>('AMQP_ADMIN_GATEWAY_REALTIME_EVENT_QUEUE'),
        exchange: config.getOrThrow<string>('AMQP_EVENTS_EXCHANGE'),
        persistent: true,
      },
      app.get(InboxReceiver),
      app.get(InboxHandlerRegistry),
    ),
  });

  app.enableShutdownHooks();
  await app.init();
  await app.startAllMicroservices();
  await app.listen(config.getOrThrow<number>('PORT'), () => {
    logger.log('Service has been started on port ' + config.getOrThrow<number>('PORT'));
  });
}

(async () => {
  await bootstrap();
})();
