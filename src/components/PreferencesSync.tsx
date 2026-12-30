import { useEffect } from "react";
import { usePreferences } from "@/hooks/preferences/usePreferences";
import { applyLocaleSettings } from "@/i18n";

/** Aplica el idioma y el formato de fecha guardados en la cuenta al abrir la aplicación. */
export const PreferencesSync = () => {
  const { data: preferences } = usePreferences();

  useEffect(() => {
    if (preferences) applyLocaleSettings(preferences);
  }, [preferences]);

  return null;
};
