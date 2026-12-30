export interface PageParams {
  /** La primera es la 1. */
  page?: number;
  pageSize?: number;
}

export interface PageInfo {
  /** La página devuelta: si la pedida ya no existe, la API da la última. */
  page: number;
  pageSize: number;
  /** Elementos de todas las páginas, con los filtros aplicados. */
  total: number;
  totalPages: number;
}

export interface Page<T> {
  items: T[];
  pagination: PageInfo;
}
