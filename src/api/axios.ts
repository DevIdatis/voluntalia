import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { ENDPOINTS } from "@/api/endpoints";
import { camelizeKeys, snakeifyKeys } from "@/lib/caseUtils";
import { Tokens } from "@/types/auth";
import {
  expireSession,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "@/lib/session";

type RetriableConfig = InternalAxiosRequestConfig & { isRetry?: boolean };

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // útil si tu API usa cookies/sesiones
});

// Un 401 de estos endpoints no significa que el access token haya caducado.
const WITHOUT_REFRESH: string[] = [
  ENDPOINTS.LOGIN,
  ENDPOINTS.LOGOUT,
  ENDPOINTS.REFRESH,
];

// Una sola renovación aunque fallen varias peticiones a la vez.
let refreshing: Promise<string> | null = null;

const refreshAccessToken = () => {
  const usedToken = getRefreshToken();
  refreshing ??= api
    .post<Tokens>(ENDPOINTS.REFRESH, { refreshToken: usedToken })
    .then(({ data }) => {
      // Cada refresh token sirve una vez: hay que guardar también el nuevo.
      setTokens(data);
      return data.accessToken;
    })
    .catch((error: AxiosError) => {
      // Sin conexión no se cierra la sesión: el refresh token puede seguir siendo válido.
      const status = error.response?.status;
      if (status === 400 || status === 401) {
        // Otra pestaña ya renovó la sesión: valen sus tokens.
        const current = getRefreshToken();
        if (current && current !== usedToken) return getAccessToken();
        expireSession();
      }
      throw error;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

// Interceptor de requests (añade el token JWT y convierte el body a snake_case)
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // No tocar FormData (subida de archivos) ni bodies vacíos/no-objeto.
  if (
    config.data &&
    typeof config.data === "object" &&
    !(config.data instanceof FormData)
  ) {
    config.data = snakeifyKeys(config.data);
  }

  return config;
});

// Interceptor de responses (convierte a camelCase y renueva la sesión caducada)
api.interceptors.response.use(
  (response) => {
    // No tocar blobs (descargas de archivos) ni respuestas no-objeto.
    if (
      response.data &&
      typeof response.data === "object" &&
      !(response.data instanceof Blob)
    ) {
      response.data = camelizeKeys(response.data);
    }
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const canRefresh =
      error.response?.status === 401 &&
      config &&
      !config.isRetry &&
      !WITHOUT_REFRESH.includes(config.url ?? "") &&
      getAccessToken();
    if (!canRefresh) return Promise.reject(error);

    const usedToken = String(config.headers.Authorization ?? "").replace("Bearer ", "");
    try {
      // Si otra petición ya renovó el token, basta con repetir esta.
      if (usedToken === getAccessToken()) await refreshAccessToken();
    } catch {
      return Promise.reject(error);
    }

    config.isRetry = true;
    return api(config);
  }
);

export default api;
