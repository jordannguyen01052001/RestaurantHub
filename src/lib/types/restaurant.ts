export interface Restaurant {
  id: string;
  name: string;
  owner: string;
  createdAt: Date;
  updatedAt: Date;
  settings: {
    currency: 'VND' | 'USD';
    timezone: string;
    language: 'vi' | 'en';
  };
}
