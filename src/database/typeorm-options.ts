import { join } from 'node:path';
import { DataSourceOptions } from 'typeorm';

export interface DatabaseSettings {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  timezone?: string;
  logging?: boolean;
  migrationsRun?: boolean;
}

export function createDatabaseOptions(
  settings: DatabaseSettings,
): DataSourceOptions {
  return {
    type: 'mysql',
    host: settings.host,
    port: settings.port,
    username: settings.username,
    password: settings.password,
    database: settings.database,
    charset: 'utf8mb4',
    timezone: settings.timezone ?? '+08:00',
    entities: [join(__dirname, '..', '**', '*.entity.{js,ts}')],
    migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
    synchronize: false,
    migrationsRun: settings.migrationsRun ?? false,
    logging: settings.logging ?? false,
    migrationsTableName: 'typeorm_migrations',
  } as DataSourceOptions;
}
