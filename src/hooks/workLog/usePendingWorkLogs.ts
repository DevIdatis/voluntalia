import { useQuery } from "@tanstack/react-query";
import { getPendingWorkLogs } from "@/services/workLogService";
import { PendingWorkLog } from "@/types/workLog";

// La API solo da la lista a los coordinadores: enabled evita pedirla sin permiso
export const usePendingWorkLogs = (enabled = true) => {
  return useQuery<PendingWorkLog[], Error>({
    queryKey: ["worklog", "pending"],
    queryFn: getPendingWorkLogs,
    enabled,
    staleTime: 1000 * 60,
  });
};
