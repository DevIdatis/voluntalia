import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createActivity } from "@/services/activityService";
import { ActivityTask, SaveActivityDTO } from "@/types/activity";

export const useCreateActivity = () => {
  const queryClient = useQueryClient();
  
  return useMutation<ActivityTask, Error, SaveActivityDTO>({
    mutationFn: createActivity,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
    },
  });
};