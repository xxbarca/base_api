import { Body, Delete, Get, Param, Patch, Post, Type } from '@nestjs/common';
import { BaseEntity } from '@/common/entities/base.entity';
import { DeepPartial } from 'typeorm';
import { DtoValidationPipe } from '@/common/pipes/validation.pipe';
import { BaseCrudService } from '@/common/services/base-crud.service';
import { ApiOperation } from '@nestjs/swagger';

type DtoClass<T> = Type<T>;

export abstract class BaseCrudController<
  T extends BaseEntity,
  CreateDto extends DeepPartial<T>,
  UpdateDto extends DeepPartial<T>,
> {
  private readonly createValidation: DtoValidationPipe<CreateDto>;
  private readonly updateValidation: DtoValidationPipe<UpdateDto>;

  protected constructor(
    protected readonly service: BaseCrudService<T, CreateDto, UpdateDto>,
    createDtoClass: DtoClass<CreateDto>,
    updateDtoClass: DtoClass<UpdateDto>,
  ) {
    this.createValidation = new DtoValidationPipe(createDtoClass);
    this.updateValidation = new DtoValidationPipe(updateDtoClass);
  }

  @Post()
  @ApiOperation({ summary: '新增记录' })
  async create(@Body() body: Record<string, unknown>): Promise<T> {
    return this.service.create(await this.createValidation.transform(body));
  }

  @Get(':id')
  @ApiOperation({ summary: '查询记录详情' })
  findOne(@Param('id') id: string): Promise<T> {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '更新记录' })
  async update(
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ): Promise<T> {
    return this.service.update(id, await this.updateValidation.transform(body));
  }

  @Delete(':id')
  @ApiOperation({ summary: '软删除记录' })
  remove(@Param('id') id: string): Promise<{ id: string }> {
    return this.service.remove(id);
  }
}
