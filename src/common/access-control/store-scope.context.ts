import { StoreScope } from '@/common/access-control/store-scope.types';
import { AsyncLocalStorage } from 'async_hooks';

interface StoreScopeContext {
  scope?: StoreScope;
}

const storage = new AsyncLocalStorage<StoreScopeContext>();

/** 在请求生命周期内创建门店范围上下文。 */
export function runWithStoreScopeContext<T>(callback: () => T): T {
  return storage.run({}, callback);
}

/** 写入当前请求的门店范围。 */
export function setCurrentStoreScope(scope: StoreScope): void {
  const context = storage.getStore();
  if (context) context.scope = scope;
}

/** 读取当前请求的门店范围。 */
export function getCurrentStoreScope(): StoreScope | undefined {
  return storage.getStore()?.scope;
}
