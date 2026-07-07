export type TableStatus = 'occupied' | 'free' | 'reserved';

export interface RestaurantTable {
  id: string;
  restaurantId: string;
  label: string;              // e.g. "Table #14"
  capacity: number;
  status: TableStatus;
  currentOrderId: string | null;
  groupTableIds?: string[] | null; // ids of every table in this merge group, including itself; null when not merged
  occupiedSince: Date | null; // set when status transitions to 'occupied'; cleared when freed
  section?: string;
  createdAt: Date;
  updatedAt: Date;
}
