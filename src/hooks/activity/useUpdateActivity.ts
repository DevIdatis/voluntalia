import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateActivity } from "@/services/activityService";
import { ActivityTask, SaveActivityDTO } from "@/types/activity";

export const useUpdateActivity = () => {
  const queryClient = useQueryClient();
  
  return useMutation<ActivityTask, Error, { id: string; data: Partial<SaveActivityDTO> }>({
    mutationFn: ({ id, data }) => updateActivity(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
    },
  });
};