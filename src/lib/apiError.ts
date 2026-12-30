import { isAxiosError } from "axios";
import { translateApiMessage } from "@/i18n/apiMessages";

/** Mensaje de la API ({ error: string | string[] }) o, si no lo hay, el alternativo. */
export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (!isAxiosError(error)) return fallback;
  // Los errores internos no dicen nada útil al usuario.
  if (!error.response || (error.response.status >= 500 && !error.response.data?.code)) {
    return fallback;
  }
  const message = error.response.data?.error;
  if (Array.isArray(message)) return message.map(translateApiMessage).join(". ");
  return typeof message === "string" && message ? translateApiMessage(message) : fallback;
};

/** Lo pedido no existe o no se puede ver. */
export const isNotFound = (error: unknown): boolean => isAxiosError(error) && error.response?.status === 404;

/** Código de error de la API, si lo envía (p. ej. INVALID_TOKEN). */
export const getApiErrorCode = (error: unknown): string | undefined =>
  isAxiosError(error) ? error.response?.data?.code : undefined;
