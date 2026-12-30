import api from "@/api/axios";
import { snakeifyKeys } from "@/lib/caseUtils";
import { Page, PageInfo } from "@/types/pagination";

/** Pide una página de un listado. `key` es el nombre con el que la API devuelve los elementos. */
export const getPage = async <T>(url: string, key: string, params: object = {}): Promise<Page<T>> => {
  // El interceptor solo convierte el cuerpo, no los parámetros
  const { data } = await api.get<Record<string, unknown>>(url, { params: snakeifyKeys(params) });
  return { items: data[key] as T[], pagination: data.pagination as PageInfo };
};
