import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

/** 最小启动壳：全局装配（安全头、CORS、管道、拦截器）按任务清单重新实现。 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const prefix = config.get<string>('API_PREFIX', 'api/v1');
  const port = Number(config.get<string>('PORT', '3200'));

  app.setGlobalPrefix(prefix);
  app.enableShutdownHooks();

  await app.listen(port);
  new Logger('Bootstrap').log(
    `app listening on http://localhost:${port}/${prefix}`,
  );
}

void bootstrap();
