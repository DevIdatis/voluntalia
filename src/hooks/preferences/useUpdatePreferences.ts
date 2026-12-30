import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updatePreferences } from "@/services/preferencesService";
import { applyLocaleSettings } from "@/i18n";
import { UserPreferences, UpdateUserPreferencesDTO } from "@/types/preferences";

export const useUpdatePreferences = () => {
  const queryClient = useQueryClient();

  return useMutation<UserPreferences, Error, UpdateUserPreferencesDTO>({
    mutationFn: updatePreferences,
    onSuccess: (data) => {
      queryClient.setQueryData(["preferences"], data);
      applyLocaleSettings(data);
    },
  });
};
