import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getMyWeek, getMyWorkLogs, getMyWorkLogSummary } from "@/services/workLogService";
import { Page } from "@/types/pagination";
import { WorkLog, WorkLogFilters, WorkLogSummary, WorkLogWeek } from "@/types/workLog";

const STALE_TIME = 1000 * 60; // 1 min de cache

export const useWorkLog = (filters: WorkLogFilters) => {
  return useQuery<Page<WorkLog>, Error>({
    queryKey: ["worklog", "me", filters],
    queryFn: () => getMyWorkLogs(filters),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME,
  });
};

export const useWorkLogSummary = () => {
  return useQuery<WorkLogSummary, Error>({
    queryKey: ["worklog", "summary"],
    queryFn: getMyWorkLogSummary,
    staleTime: STALE_TIME,
  });
};

/** Horas propias en la semana de `date` (AAAA-MM-DD). Sin fecha no pide nada. */
export const useWorkLogWeek = (date: string) => {
  return useQuery<WorkLogWeek, Error>({
    queryKey: ["worklog", "week", date],
    queryFn: () => getMyWeek(date),
    enabled: !!date,
    staleTime: STALE_TIME,
  });
};
