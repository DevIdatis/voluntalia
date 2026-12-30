import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getActivities, getActivitySummary } from "@/services/activityService";
import { ActivityFilters, ActivitySummary, ActivityTask } from "@/types/activity";
import { Page } from "@/types/pagination";

export const useActivities = (filters: ActivityFilters, enabled = true) => {
  return useQuery<Page<ActivityTask>, Error>({
    queryKey: ["activities", "list", filters],
    queryFn: () => getActivities(filters),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const useActivitySummary = () => {
  return useQuery<ActivitySummary, Error>({
    queryKey: ["activities", "summary"],
    queryFn: getActivitySummary,
  });
};
