export type ProductCategory = 'WATCH' | 'PHONE' | 'TABLET' | 'PC' | 'ACCESSORIES';
export type TaxClass = 'NONE' | 'TVA_7' | 'TVA_10' | 'TVA_20';
export type ProductStatus = 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK' | 'COMING_SOON' | 'DISCONTINUED';
export type ProductVisibility = 'PUBLIC' | 'PRIVATE' | 'HIDDEN';

export const PRODUCT_CATEGORIES: ProductCategory[] = ['WATCH', 'PHONE', 'TABLET', 'PC', 'ACCESSORIES'];
export const TAX_CLASSES: TaxClass[] = ['NONE', 'TVA_7', 'TVA_10', 'TVA_20'];

export interface ProductVariantDTO {
  id?: number;
  color?: string;
  ram?: string;
  storage?: string;
  price: number;
  quantity: number;
}

// Present on an existing image (has an id) when editing, or a
// newly-added one built from an upload response — used when a product
// update needs to submit the gallery as JSON (reorder metadata, altText
// edits). Actual file bytes always go through the multipart upload
// endpoints, never through this DTO.
export interface ProductImageRequestDTO {
  id?: number;
  imageUrl: string;
  altText?: string;
  displayOrder?: number;
  // Wire name is "primary", not "isPrimary" — Jackson strips the "is"
  // prefix from the backend's Lombok boolean getter.
  primary?: boolean;
}

export interface ProductImageDTO {
  id: number;
  imageUrl: string;
  altText?: string;
  displayOrder: number;
  primary: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductRequestDTO {
  barcode?: string;
  name: string;
  description?: string;

  price?: number;
  oldPrice?: number;
  discount?: number;
  inStock: boolean;
  quantity?: number;
  brand?: string;
  category: ProductCategory;
  taxClass?: TaxClass;
  variants?: ProductVariantDTO[];
  status?: ProductStatus;
  visibility?: ProductVisibility;
  metaTitle?: string;
  metaDescription?: string;
  // Only used on the JSON creation/update path (external URLs, or
  // re-submitting an already-uploaded gallery's metadata). New file
  // uploads never populate this — they go through ProductService's
  // multipart methods instead.
  images?: ProductImageRequestDTO[];
}

export interface ProductResponseDTO {
  productId: string;
  barcode?: string;
  name: string;
  slug?: string;
  description?: string;
  brand?: string;
  price: number;
  oldPrice?: number;
  discount?: number;
  effectivePrice: number;
  inStock: boolean;
  quantity?: number;
  totalQuantity: number;
  category: ProductCategory;
  taxClass?: TaxClass;
  status: ProductStatus;
  visibility: ProductVisibility;
  hasVariants: boolean;
  variants?: ProductVariantDTO[];
  // The thumbnail to use everywhere a single image is needed — kept in
  // sync with whichever gallery image is primary.
  mainImage?: string;
  // Legacy alias the backend deliberately keeps equal to mainImage, for
  // callers (list/search/wishlist/cart/orders) that only want one string.
  imageUrl?: string;
  // Full ordered gallery — use this for the admin gallery UI, never the
  // old string[] shape.
  images?: ProductImageDTO[];
  isFeatured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
  averageRating?: number;
  ratingCount?: number;
  // Only present on the single-product detail response — see backend's
  // ProductResponseDTO comment for why list endpoints omit this.
  ratingDistribution?: Record<number, number>;
  views?: number;
  wishlistCount?: number;
  cartCount?: number;
  salesCount?: number;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string[];
  createdAt?: string;
  updatedAt?: string;
}
