import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { Public } from '@/common/decorators/public.decorator';

/**
 * 系统基础接口。
 *
 * 根信息和健康检查不要求登录，方便部署探活和查看 API 入口。
 */
@Public()
@ApiTags('系统')
@Controller()
export class AppController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  /**
   * 返回 API 基本信息。
   *
   * 包括版本、文档地址和统一接口前缀。
   */
  @Get()
  @ApiOperation({ summary: 'API 基本信息' })
  getInfo() {
    return {
      name: 'base_api',
      version: '0.1.0',
      docs: '/docs',
      apiPrefix: `/${this.config.get<string>('API_PREFIX', 'api/v1')}`,
    };
  }

  /**
   * 健康检查。
   *
   * 校验应用进程和数据库连通性，供容器、负载均衡或监控探活。
   */
  @Get('health')
  @ApiOperation({ summary: '健康检查' })
  async health() {
    await this.dataSource.query('SELECT 1');
    return {
      status: 'ok',
      database: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
