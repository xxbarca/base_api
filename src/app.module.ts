import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { validateEnvironment } from '@/common/config/env.validation';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createDatabaseOptions } from '@/database/typeorm-options';
import { DatabaseModule } from '@/database/database.module';
import { AuthModule } from '@/modules/auth/auth.module';

const SUPPORTED_ENVIRONMENTS = new Set(['development', 'production', 'test']);

/**
 * 环境文件按 NODE_ENV 选择，后面的文件只做兜底：
 * .env.<NODE_ENV> > .env。
 * NODE_ENV 必须由启动脚本或部署平台注入，不能靠环境文件自己声明。
 */
function resolveEnvFilePaths(): string[] {
  const raw = (process.env.NODE_ENV ?? 'development').trim();
  const nodeEnv = SUPPORTED_ENVIRONMENTS.has(raw) ? raw : 'development';
  return [`.env.${nodeEnv}`, '.env'];
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolveEnvFilePaths(),
      validate: validateEnvironment,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...createDatabaseOptions({
          host: config.get<string>('DB_HOST', '127.0.0.1'),
          port: Number(config.get<string>('DB_PORT', '3306')),
          username: config.get<string>('DB_USERNAME', 'root'),
          password: config.get<string>('DB_PASSWORD', ''),
          database: config.get<string>('DB_DATABASE', 'base_api'),
          timezone: config.get<string>('DB_TIMEZONE', '+08:00'),
          logging: config.get<string>('DB_LOGGING', 'false') === 'true',
          migrationsRun:
            config.get<string>('DB_MIGRATIONS_RUN', 'false') === 'true',
        }),
        retryAttempts: 3,
        retryDelay: 2000,
      }),
    }),
    DatabaseModule,
    AuthModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
