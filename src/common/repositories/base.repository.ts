import {
  DeepPartial,
  FindManyOptions,
  FindOptionsOrder,
  FindOptionsWhere,
  In,
  Like,
  ObjectLiteral,
  QueryFailedError,
  Repository,
} from 'typeorm';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { assertStoreAllowed } from '@/common/access-control/current-store-scope.decorator';
import { getCurrentStoreScope } from '@/common/access-control/store-scope.context';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';
import { PaginateMeta } from '@/common/interfaces/paginate-result.interface';

export interface PaginateOptions<T extends ObjectLiteral> {
  where?: FindOptionsWhere<T> | FindOptionsWhere<T>[];
  relations?: string[];
  keywordFields?: (keyof T & string)[];
  order?: FindOptionsOrder<T>;
}

export abstract class BaseRepository<T extends ObjectLiteral> {
  protected constructor(
    protected readonly repository: Repository<T>,
    private readonly entityLabel: string,
  ) {}

  get queryRepository(): Repository<T> {
    return this.repository;
  }

  async findById(id: string, relations: string[] = []): Promise<T> {
    const entity = await this.repository.findOne({
      where: { id } as unknown as FindOptionsWhere<T>,
      relations,
    });
    if (!entity) {
      throw new NotFoundException(`${this.entityLabel} ${id} not found`);
    }
    this.assertEntityScope(entity);
    return entity;
  }

  async findByIdOrNull(id: string): Promise<T | null> {
    const entity = await this.repository.findOne({
      where: { id } as unknown as FindOptionsWhere<T>,
    });
    if (entity) {
      this.assertEntityScope(entity);
    }
    return entity;
  }

  async findOneBy(where: FindOptionsWhere<T>): Promise<T | null> {
    const entity = await this.repository.findOne({
      where: this.applyStoreScope(where) as FindOptionsWhere<T>,
    });
    if (entity) {
      this.assertEntityScope(entity);
    }
    return entity;
  }

  async create(data: DeepPartial<T>): Promise<T> {
    const scope = getCurrentStoreScope();
    if (
      this.repository.metadata.tableName === 'stores' &&
      scope &&
      !scope.all
    ) {
      throw new ForbiddenException('只有超级管理员可以新增门店');
    }
    const storeId = (data as Record<string, unknown>).storeId;
    if (typeof storeId === 'string') {
      assertStoreAllowed(storeId, scope);
    }
    return this.saveWithConflictHandling(this.repository.create(data));
  }

  async update(id: string, data: DeepPartial<T>): Promise<T> {
    const entity = await this.findById(id);
    Object.assign(entity, data);
    return this.saveWithConflictHandling(entity);
  }

  private async saveWithConflictHandling(entity: T): Promise<T> {
    try {
      return await this.repository.save(entity);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as QueryFailedError & { driverError?: { code?: string } })
          .driverError?.code === 'ER_DUP_ENTRY'
      ) {
        throw new BadRequestException('唯一字段冲突，请检查后重试');
      }
      throw error;
    }
  }

  async softDelete(id: string): Promise<{ id: string }> {
    await this.findById(id);
    await this.repository.softDelete(id);
    return { id };
  }

  async restore(id: string): Promise<T> {
    await this.repository.restore(id);
    return this.findById(id);
  }

  async count(where?: FindOptionsWhere<T>): Promise<number> {
    return this.repository.count({ where: this.applyStoreScope(where ?? {}) });
  }

  async paginate(query: PaginationQueryDto, options: PaginateOptions<T> = {}) {
    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 10));
    const keyword = query.keyword?.trim();

    let where: FindOptionsWhere<T> | FindOptionsWhere<T>[] =
      this.applyStoreScope(options.where || {});
    if (keyword && options.keywordFields?.length) {
      const conditions: FindOptionsWhere<T>[] = Array.isArray(where)
        ? where
        : [where];
      where = conditions.flatMap((condition): FindOptionsWhere<T>[] =>
        options.keywordFields!.map((field) => ({
          ...condition,
          [field]: Like(`%${keyword}%`),
        })),
      );
    }
    const sortBy =
      query.sortBy &&
      this.repository.metadata.findColumnWithPropertyName(query.sortBy)
        ? query.sortBy
        : undefined;
    const order = (
      sortBy
        ? { [sortBy]: query.sortOrder }
        : (options.order ?? { createdAt: 'DESC' })
    ) as FindOptionsOrder<T>;

    const findOptions: FindManyOptions<T> = {
      where,
      relations: options.relations,
      order,
      skip: (page - 1) * pageSize,
      take: pageSize,
    };

    const [items, total] = await this.repository.findAndCount(findOptions);
    const meta: PaginateMeta = {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
      hasNext: page * pageSize < total,
      hasPrevious: page > 1,
    };

    return { items, meta };
  }

  /**
   * 为列表和统计自动附加门店条件。
   *
   * 业务服务显式传了 storeId 时信任 StoreScopeGuard 的越权校验；
   * 未传时，非超级管理员自动收窄到授权门店。
   */
  private applyStoreScope(
    where: FindOptionsWhere<T> | FindOptionsWhere<T>[],
  ): FindOptionsWhere<T> | FindOptionsWhere<T>[] {
    const scope = getCurrentStoreScope();
    if (!scope || scope.all) return where;

    const metadata = this.repository.metadata;
    const key =
      metadata.tableName === 'stores'
        ? 'id'
        : metadata.findColumnWithPropertyName('storeId')
          ? 'storeId'
          : null;
    if (!key) return where;
    const scoped = { [key]: In(scope.storeIds) } as FindOptionsWhere<T>;
    if (Array.isArray(where)) {
      return where.map((condition) =>
        (condition as Record<string, unknown>)[key] !== undefined
          ? condition
          : { ...condition, ...scoped },
      );
    }

    if ((where as Record<string, unknown>)[key] !== undefined) {
      return where;
    }

    return { ...where, ...scoped };
  }

  /** 校验单条资源所属门店是否在当前授权范围内。 */
  private assertEntityScope(entity: T): void {
    const record = entity as Record<string, unknown>;
    assertStoreAllowed(
      typeof record.storeId === 'string' ? record.storeId : undefined,
    );
    if (this.repository.metadata.tableName === 'stores') {
      assertStoreAllowed(typeof record.id === 'string' ? record.id : undefined);
    }
  }
}
