import api from "@/api/axios";
import { ENDPOINTS } from "@/api/endpoints";
import { AppNotification, NotificationPage, SendNotificationDTO } from "@/types/notification";
import { PageInfo, PageParams } from "@/types/pagination";
import { snakeifyKeys } from "@/lib/caseUtils";

export const getNotifications = async (params: PageParams): Promise<NotificationPage> => {
  const { data } = await api.get<{ data: AppNotification[]; pagination: PageInfo; unread: number }>(
    ENDPOINTS.NOTIFICATIONS,
    { params: snakeifyKeys(params) }
  );
  return { items: data.data, pagination: data.pagination, unread: data.unread };
};

export const sendNotification = async (data: SendNotificationDTO): Promise<void> => {
  await api.post(`${ENDPOINTS.NOTIFICATIONS}/send`, data);
};

export const markNotificationAsRead = async (id: string): Promise<void> => {
  await api.patch(`${ENDPOINTS.NOTIFICATIONS}/${id}/read`);
};
