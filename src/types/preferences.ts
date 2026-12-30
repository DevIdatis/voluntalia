import { LocaleSettings } from "@/i18n";

export interface UserPreferences extends LocaleSettings {
  emailNotifications: boolean;
}

export type UpdateUserPreferencesDTO = Partial<UserPreferences>;
