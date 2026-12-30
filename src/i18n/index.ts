import { useSyncExternalStore } from "react";
import { es } from "./es";

/** Los textos se escriben en inglés en el código; ese mismo texto es la clave en `es.ts`. */
export type TextKey = keyof typeof es;
export type Language = "en" | "es";

export const LANGUAGES = ["auto", "en", "es"] as const;
export const DATE_FORMATS = ["auto", "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"] as const;

export interface LocaleSettings {
  /** "auto" sigue el idioma del navegador. */
  language: (typeof LANGUAGES)[number];
  dateFormat: (typeof DATE_FORMATS)[number];
}

const STORAGE_KEY = "locale";

const pick = <T,>(options: readonly T[], value: unknown): T =>
  options.includes(value as T) ? (value as T) : options[0];

// Se recuerda en el navegador para que la pantalla de acceso salga ya en ese idioma
const readStored = (): LocaleSettings => {
  let stored: Partial<LocaleSettings> | null = null;
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    // Valor ilegible: se usa el automático
  }
  return {
    language: pick(LANGUAGES, stored?.language),
    dateFormat: pick(DATE_FORMATS, stored?.dateFormat),
  };
};

let settings = readStored();
const listeners = new Set<() => void>();

const browserLanguage = () => (typeof navigator !== "undefined" && navigator.language) || "en-US";
const isLanguage = (locale: string, language: Language) => locale.toLowerCase().split("-")[0] === language;

export const getLanguage = (): Language => {
  if (settings.language !== "auto") return settings.language;
  return isLanguage(browserLanguage(), "es") ? "es" : "en";
};

/** Para fechas y horas: la variante del navegador (es-MX, en-GB...) si coincide con el idioma. */
export const getLocale = (): string => {
  const language = getLanguage();
  return isLanguage(browserLanguage(), language) ? browserLanguage() : language;
};

export const getLocaleSettings = (): LocaleSettings => settings;

/** Idioma y título de la página; `main.tsx` lo llama al arrancar. */
export const updateDocument = () => {
  document.documentElement.lang = getLanguage();
  document.title = t("VoluntALIA - Volunteer Portal");
};

export const applyLocaleSettings = ({ language, dateFormat }: LocaleSettings): void => {
  if (language === settings.language && dateFormat === settings.dateFormat) return;
  settings = { language, dateFormat };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  updateDocument();
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Quien lo use se vuelve a pintar al cambiar el idioma o el formato de fecha. */
export const useLocaleSettings = () => useSyncExternalStore(subscribe, getLocaleSettings);

type Params = Record<string, string | number>;

/** Una cifra con el separador decimal del idioma: 16.3 o 16,3. */
export const tNumber = (value: string | number): string =>
  typeof value === "number" ? value.toLocaleString(getLocale()) : value;

const interpolate = (text: string, params?: Params) =>
  params ? text.replace(/\{(\w+)\}/g, (match, name) => tNumber(params[name] ?? match)) : text;

/** Traduce un texto. Fuera de un componente o función se usa `msg` y se traduce al mostrarlo. */
export const t = (text: TextKey, params?: Params): string =>
  interpolate(getLanguage() === "es" ? es[text] : text, params);

/** Marca un texto definido en una constante del módulo, cuando aún no se sabe el idioma. */
export const msg = <K extends TextKey>(text: K): K => text;

/** Texto que ya está en una variable: si no está en el diccionario, se deja igual. */
export const tText = (text: string): string =>
  getLanguage() === "es" ? (es[text as TextKey] ?? text) : text;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

/** Textos que vienen de los datos (categorías, estados, roles): si no se conocen, se dejan igual. */
export const tData = (text: string | null | undefined): string => {
  if (!text) return "";
  return getLanguage() === "es" ? (es[capitalize(text) as TextKey] ?? text) : text;
};

/** Como `tData`, siempre con la inicial en mayúscula. */
export const tCapitalized = (text: string): string => tText(capitalize(text));

export const tHours = (hours: number): string =>
  hours === 1 ? t("1 hour") : t("{count} hours", { count: hours });
