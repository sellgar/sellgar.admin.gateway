import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';

import { Public } from '../identity_srv/helpers/session-auth/decorators/public.decorator';

@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly database: DataSource) {}

  @Public()
  @Get()
  async getHealth() {
    try {
      await this.database.query(
        'SELECT event_uuid FROM inbox_event WHERE false UNION ALL SELECT event_uuid FROM outbox_event WHERE false',
      );
    } catch {
      throw new ServiceUnavailableException({ status: 'unavailable', service: 'sellgar.admin.gateway' });
    }
    return {
      status: 'ok',
      service: 'sellgar.admin.gateway',
    };
  }
}
