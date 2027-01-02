import 'dotenv/config';
import { DataSource } from 'typeorm';
import { databaseOptions } from './database.options';
import { UnifiedInboxOutbox1798895000000 } from './migrations/1798895000000-unified-inbox-outbox';

export default new DataSource({
  ...databaseOptions(process.env),
  migrations: [UnifiedInboxOutbox1798895000000],
  migrationsTableName: 'typeorm_migrations',
});
