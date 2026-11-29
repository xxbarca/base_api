import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { SortOrder } from '@/common/enums/status.enum';

/**
 * 通用分页查询参数。
 *
 * 所有列表接口都复用这组参数；业务 DTO 可在此基础上追加筛选字段。
 */
export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1, description: '当前页码' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page = 1;

  @ApiPropertyOptional({
    default: 10,
    minimum: 1,
    maximum: 100,
    description: '每页条数',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  pageSize = 10;

  @ApiPropertyOptional({ description: '搜索关键词' })
  @IsString()
  @IsOptional()
  keyword?: string;

  @ApiPropertyOptional({ enum: ['on', 'off'], description: '启用或停用状态' })
  @IsIn(['on', 'off'])
  @IsOptional()
  status?: 'on' | 'off';

  @ApiPropertyOptional({ description: '门店 ID' })
  @IsString()
  @IsOptional()
  storeId?: string;

  @ApiPropertyOptional({ description: '排序字段' })
  @IsString()
  @IsOptional()
  sortBy?: string;

  @ApiPropertyOptional({
    enum: SortOrder,
    default: SortOrder.DESC,
    description: '排序方向',
  })
  @IsIn(Object.values(SortOrder))
  @IsOptional()
  sortOrder: SortOrder = SortOrder.DESC;
}

/** 启用/停用状态变更参数。 */
export class UpdateStatusDto {
  @ApiProperty({ enum: ['on', 'off'], description: '目标状态' })
  @IsIn(['on', 'off'])
  status!: 'on' | 'off';
}
