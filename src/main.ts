import cookieParser from 'cookie-parser';
import { ForbiddenException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import type { NextFunction, Request, Response } from 'express';
import { ResponseInterceptor } from '@/common/interceptors/response.interceptor';
import { HttpExceptionFilter } from '@/common/filters/http-exception.filter';
import { AppValidationPipe } from '@/common/pipes/validation.pipe';
import { ADMIN_SESSION_COOKIE } from '@/modules/auth/auth.constants';

// 配置已经校验过，这里统一使用归一化后的值，避免启动逻辑直接读裸 process.env。
// 订单日期、优惠券有效期和统计口径统一按北京时间，避免部署机器时区不同造成跨日。
process.env.TZ = process.env.TZ || 'Asia/Shanghai';
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');
  const config = app.get(ConfigService);

  const nodeEnv = config.get<string>('NODE_ENV', 'development');
  const isProduction = nodeEnv === 'production';
  const prefix = config.get<string>('API_PREFIX', 'api/v1');
  const port = Number(config.get<string>('PORT', '3200'));
  const allowedOrigins = adminOrigins(config);

  // 1. cookie-parser
  app.use(cookieParser());
  // 2. 安全响应头
  app.use(applySecurityHeaders(isProduction, `/${prefix}`));
  // 4. 全局前缀
  app.setGlobalPrefix(prefix);
  // 5. CORS 白名单
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, allow?: boolean) => void,
    ) => {
      callback(null, !origin || allowedOrigins.includes(origin));
    },
    credentials: true,
  });
  // 6. 变更请求同源校验，防 CSRF
  app.use(assertSameOriginForMutations(allowedOrigins));

  // 7. 设置统一响应
  app.useGlobalPipes(new AppValidationPipe());
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();

  const swaggerEnabled =
    config.get<string>('SWAGGER_ENABLED', 'false') === 'true';
  if (swaggerEnabled || !isProduction) {
    const documentConfig = new DocumentBuilder()
      .setTitle('base_api')
      .setDescription('后端重写脚手架')
      .setVersion('0.1.0')
      .addCookieAuth(ADMIN_SESSION_COOKIE)
      .build();
    const document = SwaggerModule.createDocument(app, documentConfig);
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }

  await app.listen(port);
  logger.log(`app listening on http://localhost:${port}/${prefix}`);
  logger.log(
    `database target: ${config.get('DB_HOST')}:${config.get('DB_PORT')}/${config.get('DB_DATABASE')}`,
  );
}

/**
 * 统一安全响应头。
 *
 * API 响应禁止嵌入和外部资源加载；
 * Swagger 页面不在 /api/v1 下，不套用严格 CSP。
 */
function applySecurityHeaders(isProduction: boolean, apiPathPrefix: string) {
  return (request: Request, response: Response, next: NextFunction): void => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    );

    if (
      request.path === apiPathPrefix ||
      request.path.startsWith(`${apiPathPrefix}/`)
    ) {
      response.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      );
    }

    if (request.secure || isProduction) {
      response.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains',
      );
    }

    next();
  };
}

/** 允许的后台来源；生产环境由 ADMIN_ORIGINS 校验后传入。 */
function adminOrigins(config: ConfigService): string[] {
  const configured = (config.get<string>('ADMIN_ORIGINS', '') ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return configured.length
    ? configured
    : ['http://localhost:3100', 'http://127.0.0.1:3100'];
}

/**
 * 变更类请求校验 Origin / Referer。
 *
 * 同 host 或白名单来源放行，其余返回 403。
 * 没有 Origin / Referer 的请求放行，兼容 curl、服务端调用和旧客户端。
 */
function assertSameOriginForMutations(allowedOrigins: string[]) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    if (!MUTATING_METHODS.has(request.method)) {
      next();
      return;
    }

    const source = request.headers.origin ?? request.headers.referer;
    if (!source) {
      next();
      return;
    }

    try {
      const url = new URL(String(source));
      const host = request.headers.host;

      if ((host && url.host === host) || allowedOrigins.includes(url.origin)) {
        next();
        return;
      }
    } catch {
      // 非法 URL 按跨域请求处理。
    }

    next(new ForbiddenException('请求来源不在允许范围内'));
  };
}

void bootstrap();
