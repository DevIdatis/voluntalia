import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getPendingWorkLogs } from "@/services/workLogService";
import { Page, PageParams } from "@/types/pagination";
import { PendingWorkLog } from "@/types/workLog";

// La API solo da la lista a los coordinadores: enabled evita pedirla sin permiso
export const usePendingWorkLogs = (params: PageParams, enabled = true) => {
  return useQuery<Page<PendingWorkLog>, Error>({
    queryKey: ["worklog", "pending", params],
    queryFn: () => getPendingWorkLogs(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60,
  });
};
