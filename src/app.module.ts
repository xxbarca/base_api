import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

const SUPPORTED_ENVIRONMENTS = new Set(['development', 'production', 'test']);

/**
 * 环境文件按 NODE_ENV 选择，.env 只做兜底。
 * NODE_ENV 由启动脚本或部署平台注入，不能靠环境文件自己声明。
 */
function resolveEnvFilePaths(): string[] {
  const raw = (process.env.NODE_ENV ?? 'development').trim();
  const nodeEnv = SUPPORTED_ENVIRONMENTS.has(raw) ? raw : 'development';
  return [`.env.${nodeEnv}`, '.env'];
}

/** 空壳根模块：数据库、鉴权、业务模块按任务清单逐个接入。 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolveEnvFilePaths(),
    }),
  ],
})
export class AppModule {}
