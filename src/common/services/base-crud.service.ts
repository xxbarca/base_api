import { BaseEntity } from '@/common/entities/base.entity';
import { DeepPartial } from 'typeorm';
import {
  BaseRepository,
  PaginateOptions,
} from '@/common/repositories/base.repository';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export abstract class BaseCrudService<
  T extends BaseEntity,
  CreateDto extends DeepPartial<T> = DeepPartial<T>,
  UpdateDto extends DeepPartial<T> = DeepPartial<T>,
> {
  protected constructor(protected readonly baseRepository: BaseRepository<T>) {}

  list(query: PaginationQueryDto, options?: PaginateOptions<T>) {
    return this.baseRepository.paginate(query, options);
  }

  findOne(id: string, relations: string[] = []): Promise<T> {
    return this.baseRepository.findById(id, relations);
  }

  create(dto: CreateDto): Promise<T> {
    return this.baseRepository.create(dto);
  }

  update(id: string, dto: UpdateDto): Promise<T> {
    return this.baseRepository.update(id, dto);
  }

  remove(id: string): Promise<{ id: string }> {
    return this.baseRepository.softDelete(id);
  }

  setStatus(id: string, status: 'on' | 'off'): Promise<T> {
    return this.baseRepository.update(id, {
      status,
    } as unknown as DeepPartial<T>);
  }
}
