export interface OrderItem {
  dishId: string;
  dishName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'paid' | 'cancelled';
export type PaymentMethod = 'qr_code' | 'cash' | null;
export type OrderType = 'dine_in' | 'takeout';

export interface Order {
  id: string;
  restaurantId: string;
  tableId: string | null;
  tableLabel: string | null;
  tableIds?: string[] | null;
  orderType: OrderType;
  createdBy: string;
  createdAt: Date;
  items: OrderItem[];
  status: OrderStatus;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paidAt: Date | null;
  paidBy: string | null;
  notes?: string;
  guestCount?: number;
  subtotal?: number;
  taxAmount?: number;
  updatedAt: Date;
  updatedBy?: string;
}

export interface Transaction {
  id: string;
  restaurantId: string;
  orderId: string;
  paymentMethod: PaymentMethod;
  amount: number;
  paidAt: Date;
  paidBy: string;
  status: 'completed' | 'pending' | 'failed' | 'refunded';
  changeAmount?: number;
}
