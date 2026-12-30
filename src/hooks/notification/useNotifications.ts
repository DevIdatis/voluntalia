import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getNotifications } from "@/services/notificationService";
import { NotificationPage } from "@/types/notification";
import { PageParams } from "@/types/pagination";

export const useNotifications = (params: PageParams) => {
  return useQuery<NotificationPage, Error>({
    queryKey: ["notifications", params],
    queryFn: () => getNotifications(params),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60, // 1 min de cache
  });
};
