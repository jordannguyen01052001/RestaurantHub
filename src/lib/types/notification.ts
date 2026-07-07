export type NotificationType = 'new_order' | 'order_ready' | 'order_updated';

export interface AppNotification {
  id: string;
  restaurantId: string;
  type: NotificationType;
  message: string;
  orderId: string | null;
  createdAt: Date;
  createdBy: string;
  read: boolean;
}
