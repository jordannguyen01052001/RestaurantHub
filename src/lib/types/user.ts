export type UserRole = 'admin' | 'manager' | 'employee';

export interface AuthUser {
  uid: string;
  email: string;
  displayName?: string;
  restaurantId?: string;
  role?: UserRole;
}

export interface RestaurantUser {
  id: string;
  restaurantId: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: Date;
  status: 'active' | 'inactive';
}
