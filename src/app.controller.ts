import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('系统')
@Controller()
export class AppController {
  @Get()
  @ApiOperation({ summary: '服务信息' })
  info(): { name: string; status: string } {
    return { name: 'base_api', status: 'ok' };
  }

  @Get('health')
  @ApiOperation({ summary: '健康检查' })
  health(): { status: 'ok'; timestamp: string } {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
