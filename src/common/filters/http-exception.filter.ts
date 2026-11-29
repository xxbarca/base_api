import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

/** 值无法转换为目标列类型时，MySQL 返回的错误码。 */
const INVALID_VALUE_CODES = new Set([
  'ER_TRUNCATED_WRONG_VALUE',
  'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD',
  'ER_WRONG_VALUE',
  'ER_WRONG_VALUE_FOR_TYPE',
  '22007', // 日期时间格式非法（SQLSTATE）
  '22003', // 数值超出范围（SQLSTATE）
]);

interface DriverError {
  code?: string;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: unknown = 'Internal server error';
    let details: unknown;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const payload = exception.getResponse();
      message =
        typeof payload === 'string'
          ? payload
          : ((payload as { message?: unknown }).message ?? 'Request failed');
      details = typeof payload === 'object' ? payload : undefined;
    } else if (exception instanceof QueryFailedError) {
      const driver = (
        exception as QueryFailedError & { driverError?: DriverError }
      ).driverError;

      if (driver?.code && INVALID_VALUE_CODES.has(driver.code)) {
        // 请求体格式错误属于客户端问题，不是服务端故障；
        // 返回 400，并且不把原始 SQL 暴露给前端。
        status = HttpStatus.BAD_REQUEST;
        message = 'Invalid value format in request payload';
        this.logger.warn(
          `${request.method} ${request.url} rejected by database: ${driver.code}`,
        );
      } else {
        this.logger.error(
          `${request.method} ${request.url} database error: ${exception.message}`,
          exception.stack,
        );
      }
    } else {
      this.logger.error(
        `${request.method} ${request.url} unhandled error`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json({
      code: status,
      message,
      details,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
