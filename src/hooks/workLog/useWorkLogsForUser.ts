import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getWorkLogsForUser, getWorkLogSummaryForUser } from "@/services/workLogService";
import { Page, PageParams } from "@/types/pagination";
import { WorkLog, WorkLogSummary } from "@/types/workLog";

// * COORDINATOR only: entries of another user. Mount it per user: it keeps the previous page while loading
export const useWorkLogsForUser = (userId: string, params: PageParams) => {
  return useQuery<Page<WorkLog>, Error>({
    queryKey: ["worklog", "user", userId, params],
    queryFn: () => getWorkLogsForUser(userId, params),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60,
  });
};

// * COORDINATOR only
export const useWorkLogSummaryForUser = (userId: string | undefined, enabled: boolean) => {
  return useQuery<WorkLogSummary, Error>({
    queryKey: ["worklog", "user", userId, "summary"],
    queryFn: () => getWorkLogSummaryForUser(userId as string),
    enabled: enabled && !!userId,
    staleTime: 1000 * 60,
  });
};
