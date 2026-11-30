import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';
import { createDatabaseOptions } from '@/database/typeorm-options';
const nodeEnv = process.env.NODE_ENV ?? 'development';

loadEnv({
  path: nodeEnv === 'production' ? '.env.production' : '.env.development',
});

loadEnv({ path: '.env' });

const AppDataSource = new DataSource(
  createDatabaseOptions({
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    username: process.env.DB_USERNAME ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_DATABASE ?? 'base_api',
    timezone: process.env.DB_TIMEZONE ?? '+08:00',
    logging: process.env.DB_LOGGING === 'true',
    migrationsRun: process.env.DB_MIGRATIONS_RUN === 'true',
  }),
);

export default AppDataSource;
