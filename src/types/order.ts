export type OrderStatus = "pending" | "preparing" | "delivered";
export type PaymentStatus = "initiated" | "pending" | "approved" | "rejected";

export interface OrderItem {
  productId: string;
  name: string;
  emoji: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  items: OrderItem[];
  subtotal?: number;
  shippingCost?: number;
  tax?: number;
  total: number;
  status: OrderStatus;
  paymentProvider: string;
  paymentReference: string;
  payment?: {
    provider: string;
    referenceCode: string;
    transactionId: string | null;
    method: string | null;
    status: PaymentStatus;
  };
  contact?: {
    email: string | null;
    phone: string | null;
  };
  delivery?: {
    country: string | null;
    city: string | null;
    region: string | null;
    address: string | null;
    postalCode: string | null;
  };
  paymentConfirmed: boolean;
  operatorNote: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  preparingAt: Date | null;
  deliveredAt: Date | null;
}

export interface NewOrderInput {
  customerName: string;
  items: OrderItem[];
  subtotal?: number;
  shippingCost?: number;
  tax?: number;
  total: number;
  contact?: {
    email?: string;
    phone?: string;
  };
  delivery?: {
    country?: string;
    city?: string;
    region?: string;
    address?: string;
    postalCode?: string;
  };
}
