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

export interface NotificationDTO {
  id: string;
  customerId: string;
  title: string;
  message: string;
  readFlag: boolean;
  createdAt: string;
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
