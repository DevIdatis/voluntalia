export interface AppNotification {
  id: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  senderName: string | null;
}

export interface SendNotificationDTO {
  message: string;
  receiverId?: string;
}
