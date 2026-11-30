import { Module } from '@nestjs/common';

import { OwnerGateway } from './gateway/owner.gateway';

@Module({ providers: [OwnerGateway], exports: [OwnerGateway] })
export class OwnerModule {}
