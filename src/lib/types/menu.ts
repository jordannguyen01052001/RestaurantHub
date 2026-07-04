export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  category: string;
  description?: string;
  price: number;
  image?: string;
  available: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryItem {
  id: string;
  restaurantId: string;
  dishId: string;
  currentStock: number;
  minimumStock: number;
  unit: string;
  lastUpdated: Date;
  lastUpdatedBy: string;
  lowStockAlert: boolean;
}
