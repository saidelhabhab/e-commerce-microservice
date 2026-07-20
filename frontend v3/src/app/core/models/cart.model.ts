export type CartStatus = 'ACTIVE' | 'CHECKED_OUT' | 'EXPIRED' | 'EMPTY';

export interface CartItemDTO {
  productId: string;
  variantId?: number;
  quantity: number;
  price: number;
}

export interface CartDTO {
  id: string;
  customerId: string;
  status: CartStatus;
  expiresAt?: string;
  items: CartItemDTO[];
}

// customerId is never sent by the client — the backend resolves it
// server-side from the JWT (see CurrentCustomerResolver on each service).
export interface AddToCartRequest {
  productId: string;
  variantId?: number;
  quantity: number;
}

export interface UpdateCartItemRequest {
  productId: string;
  variantId?: number;
  quantity: number;
}

export interface RemoveCartItemRequest {
  productId: string;
  variantId?: number;
}

export interface CheckoutResponse {
  cartId: string;
  status: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
