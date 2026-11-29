import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { validateEnvironment } from '@/common/config/env.validation';

const SUPPORTED_ENVIRONMENTS = new Set(['development', 'production', 'test']);

/**
 * 环境文件按 NODE_ENV 选择，后面的文件只做兜底：
 * .env.<env>.local > .env.<env> > .env.local > .env。
 * NODE_ENV 必须由启动脚本或部署平台注入，不能靠环境文件自己声明。
 */
function resolveEnvFilePaths(): string[] {
  const raw = (process.env.NODE_ENV ?? 'development').trim();
  const nodeEnv = SUPPORTED_ENVIRONMENTS.has(raw) ? raw : 'development';
  return [
    `.env.${nodeEnv}`,
    '.env',
  ];
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolveEnvFilePaths(),
      validate: validateEnvironment,
    }),
  ],
  controllers: [AppController],
})
export class AppModule {}
