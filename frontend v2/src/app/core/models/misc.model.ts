export type InventoryStatus = 'AVAILABLE' | 'LOW_STOCK' | 'RESERVED' | 'OUT_OF_STOCK';

export interface InventoryResponseDTO {
  id: string;
  productId: string;
  variantId?: number;
  quantityAvailable: number;
  quantityReserved: number;
  effectiveStock: number;
  status: InventoryStatus;
}

export interface InventoryRequestDTO {
  productId: string;
  variantId?: number;
  quantity: number;
}

// customerId is never sent by the client — the backend resolves it
// server-side from the JWT (see CurrentCustomerResolver in Wishlist-service).
export interface WishlistRequestDTO {
  productId: string;
  variantId?: number;
}

export interface WishlistResponseDTO {
  id: number;
  customerId: string;
  productId: string;
  productName: string;
  variantId?: number;
  hasVariants: boolean;
  price: number;
  createdAt: string;
}

export type NotificationEventType =
  | 'ORDER_CREATED'
  | 'ORDER_RESERVED'
  | 'ORDER_PAYMENT_FAILED'
  | 'ORDER_PAID'
  | 'ORDER_SHIPPED'
  | 'ORDER_DELIVERED'
  | 'ORDER_CANCELLED'
  | 'INVENTORY_RESERVED'
  | 'INVENTORY_RELEASED'
  | 'NOTIFICATION_SENT'
  | 'NOTIFICATION_FAILED'
  // Backend enum values as of now — kept as a plain string too so an
  // event type the frontend doesn't recognize yet still renders (falls
  // back to a generic icon) instead of breaking the type.
  | string;

export interface NotificationDTO {
  id: string;
  customerId: string;
  eventType: NotificationEventType;
  title: string;
  message: string;
  readFlag: boolean;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasMore: boolean;
}

export interface UnreadCountDTO {
  count: number;
}

export interface UserProfileDTO {
  id?: string;
  keycloakId: string;
  username?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  address?: string;
}

export interface RegisterRequestDTO {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}
