import {
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import type { Request } from 'express';
import { getCurrentStoreScope } from './store-scope.context';
import type { StoreScope } from './store-scope.types';

/** 读取 StoreScopeGuard 解析出的当前门店范围。 */
export const CurrentStoreScope = createParamDecorator(
  (_data: unknown, context: ExecutionContext): StoreScope => {
    const request = context.switchToHttp().getRequest<Request>();
    const scope = (request as Request & { storeScope?: StoreScope }).storeScope;
    if (!scope) {
      throw new ForbiddenException('门店范围尚未初始化');
    }
    return scope;
  },
);

/**
 * 把可选的门店查询参数合并到当前授权范围。
 *
 * - 超级管理员且未指定 storeId：返回 undefined，表示全部门店；
 * - 指定了合法 storeId：返回单店数组；
 * - 未指定且非超级管理员：返回全部授权门店；
 * - 指定越权门店：返回 403。
 */
export function resolveStoreIds(
  scope: StoreScope,
  requestedStoreId?: string,
): string[] | undefined {
  if (requestedStoreId) {
    if (!scope.all && !scope.storeIds.includes(requestedStoreId)) {
      throw new ForbiddenException('当前账号无权访问该门店的数据');
    }
    return [requestedStoreId];
  }
  if (scope.all) return undefined;
  return scope.storeIds;
}

/** 校验单条资源所属门店是否在当前授权范围内。 */
export function assertStoreAllowed(
  storeId: string | null | undefined,
  scope = getCurrentStoreScope(),
): void {
  if (!storeId || !scope || scope.all) return;
  if (!scope.storeIds.includes(storeId)) {
    throw new ForbiddenException('当前账号无权操作该门店的数据');
  }
}
