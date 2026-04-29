export interface Category {
  id: string;
  label: string;
  order?: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  emoji: string;
  active: boolean;
  order?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Settings {
  paymentUrl: string;
  adminEmail: string;
  adminEmails: string[];
  operatorPasswordHash?: string;
}
