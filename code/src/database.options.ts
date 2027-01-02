import { DataSourceOptions } from 'typeorm';

/** Shared connection settings for this gateway runtime and its migration CLI. */
export function databaseOptions(env: NodeJS.ProcessEnv): DataSourceOptions {
  for (const key of ['DATABASE_HOST', 'DATABASE_USERNAME', 'DATABASE_PASSWORD', 'DATABASE_DATABASE_NAME'])
    if (!env[key]?.trim()) throw new Error(`Missing required environment variable: ${key}`);
  const port = Number(env.DATABASE_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid DATABASE_PORT');
  return {
    type: 'postgres',
    host: env.DATABASE_HOST,
    port,
    username: env.DATABASE_USERNAME,
    password: env.DATABASE_PASSWORD,
    database: env.DATABASE_DATABASE_NAME,
    entities: [],
    synchronize: false,
  };
}
