export type TableStatus = 'occupied' | 'free' | 'reserved';

export interface RestaurantTable {
  id: string;
  restaurantId: string;
  label: string;              // e.g. "Table #14"
  capacity: number;
  status: TableStatus;
  currentOrderId: string | null;
  section?: string;
  createdAt: Date;
  updatedAt: Date;
}
