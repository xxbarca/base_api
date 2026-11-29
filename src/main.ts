import cookieParser from 'cookie-parser';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');
  const config = app.get(ConfigService);

  // 配置已经校验过，这里统一使用归一化后的值，避免启动逻辑直接读裸 process.env。
  process.env.TZ = config.get<string>('TZ', 'Asia/Shanghai');

  app.use(cookieParser());
  app.setGlobalPrefix(config.get<string>('API_PREFIX', 'api/v1'));
  app.enableShutdownHooks();

  const swaggerEnabled =
    config.get<string>('SWAGGER_ENABLED', 'false') === 'true';
  if (swaggerEnabled || config.get<string>('NODE_ENV') !== 'production') {
    const documentConfig = new DocumentBuilder()
      .setTitle('base_api')
      .setDescription('后端重写脚手架')
      .setVersion('0.1.0')
      .build();
    const document = SwaggerModule.createDocument(app, documentConfig);
    SwaggerModule.setup('docs', app, document);
  }

  const port = Number(config.get<string>('PORT', '3200'));
  await app.listen(port);
  logger.log(
    `app listening on http://localhost:${port}/${config.get<string>('API_PREFIX', 'api/v1')}`,
  );
}

void bootstrap();
