import { Auth, Tokens } from "@/types/auth";
import { User } from "@/types/user";

const TOKEN = "token";
const REFRESH_TOKEN = "refreshToken";
const USER = "user";
const KEYS = [TOKEN, REFRESH_TOKEN, USER];

// "Remember me" guarda la sesión en localStorage; si no, dura lo que la pestaña.
const activeStorage = (): Storage =>
  sessionStorage.getItem(TOKEN) ? sessionStorage : localStorage;

type Listener = () => void;
const expirationListeners = new Set<Listener>();

export const getAccessToken = () => activeStorage().getItem(TOKEN);
export const getRefreshToken = () => activeStorage().getItem(REFRESH_TOKEN);

export const getStoredUser = (): User | null => {
  try {
    return JSON.parse(activeStorage().getItem(USER) ?? "null") as User | null;
  } catch {
    return null;
  }
};

export const clearSession = () => {
  KEYS.forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
};

export const saveSession = (
  { accessToken, refreshToken, user }: Auth,
  remember = true
) => {
  clearSession();
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(TOKEN, accessToken);
  storage.setItem(REFRESH_TOKEN, refreshToken);
  storage.setItem(USER, JSON.stringify(user));
};

export const setTokens = ({ accessToken, refreshToken }: Tokens) => {
  const storage = activeStorage();
  storage.setItem(TOKEN, accessToken);
  storage.setItem(REFRESH_TOKEN, refreshToken);
};

export const setStoredUser = (user: User) =>
  activeStorage().setItem(USER, JSON.stringify(user));

/** Avisa cuando la API deja de aceptar la sesión. Devuelve la función para dejar de escuchar. */
export const onSessionExpired = (listener: Listener) => {
  expirationListeners.add(listener);
  return () => {
    expirationListeners.delete(listener);
  };
};

export const expireSession = () => {
  clearSession();
  expirationListeners.forEach((listener) => listener());
};
