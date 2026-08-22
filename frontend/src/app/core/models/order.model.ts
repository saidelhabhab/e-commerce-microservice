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
  // Id of the CustomerAddress chosen at checkout. order-service fetches it
  // authoritatively from user-service and snapshots it onto the order.
  addressId?: string;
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

  // Shipping address snapshot — undefined when the order was placed
  // without an addressId.
  shippingFullName?: string;
  shippingPhone?: string;
  shippingAddressLine1?: string;
  shippingAddressLine2?: string;
  shippingCity?: string;
  shippingState?: string;
  shippingPostalCode?: string;
  shippingCountry?: string;
}

