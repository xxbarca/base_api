/** 当前请求可见的门店范围。 */
export interface StoreScope {
  /** 是否可访问全部门店 */
  all: boolean;
  /** 授权门店 ID 列表；超级管理员为全部门店 ID */
  storeIds: string[];
  /** 主门店 ID；超级管理员为空 */
  primaryStoreId: string | null;
  /** 授权门店摘要，用于前端门店切换器 */
  stores: StoreScopeItem[];
}

/** 门店摘要。 */
export interface StoreScopeItem {
  id: string;
  name: string;
  branch: string;
  status: 'on' | 'off';
}

/** 未登录或未解析时的空范围。 */
export const EMPTY_STORE_SCOPE: StoreScope = {
  all: false,
  storeIds: [],
  primaryStoreId: null,
  stores: [],
};
