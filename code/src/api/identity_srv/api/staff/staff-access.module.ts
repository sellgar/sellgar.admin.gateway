import { Module } from '@nestjs/common';

import { RolesModule } from './role/roles.module';
import { PermissionModule } from './permission/permission.module';

@Module({ imports: [RolesModule, PermissionModule] })
export class StaffAccessModule {}
