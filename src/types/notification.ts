import { Page } from "./pagination";

export interface AppNotification {
  id: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  senderName: string | null;
}

export interface NotificationPage extends Page<AppNotification> {
  /** Sin leer en todas las páginas. */
  unread: number;
}

export interface SendNotificationDTO {
  message: string;
  receiverId?: string;
}
