export type OrderStatus =
  | 'CREATED' | 'RESERVED' | 'CONFIRMED' | 'PAID'
  | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'FAILED';

export type DeliveryStatus = 'NOT_SHIPPED' | 'IN_TRANSIT' | 'DELIVERED';

export interface OrderItemDTO {
  productId: string;
  variantId?: number;
  quantity: number;
}

// customerId is never sent by the client — the backend resolves it
// server-side from the JWT (see CurrentCustomerResolver in order-service).
export interface OrderRequestDTO {
  items: OrderItemDTO[];
}

export interface DailyStat {
  date: string;
  orders: number;
  revenue: number;
}

export interface TopProduct {
  productId: string;
  productName: string;
  quantitySold: number;
  revenue: number;
}

export interface DashboardSummary {
  todayOrders: number;
  todayRevenue: number;
  totalOrders: number;
  totalRevenue: number;
  dailySeries: DailyStat[];
  topProducts: TopProduct[];
  recentOrders: OrderResponseDTO[];
}

export interface OrderResponseDTO {
  orderId: string;
  customerId: string;
  totalAmount: number;
  status: OrderStatus;
  items: OrderItemDTO[];
  createdAt?: string;
}

