export interface PaginateMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface PaginateResult<T> {
  items: T[];
  meta: PaginateMeta;
}
