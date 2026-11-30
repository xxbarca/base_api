import type { EntityTarget, ObjectLiteral } from 'typeorm';

/**
 * Nest 和 TypeORM CLI 共用的实体注册表。
 *
 * 新增实体时必须同步补充到这里，否则迁移和运行时都找不到。
 */
export const ENTITIES: EntityTarget<ObjectLiteral>[] = [];
