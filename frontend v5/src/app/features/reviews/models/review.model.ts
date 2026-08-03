export interface ReviewDTO {
  id: string;
  productId: string;
  customerId: string;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Body for POST /api/reviews and PUT /api/reviews/{id}. productId is
 *  ignored by the backend on PUT (the {id} in the URL already identifies
 *  the review) but harmless to still send. */
export interface ReviewRequest {
  productId: string;
  rating: number;
  title: string;
  comment: string;
}

export interface ReviewPageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasMore: boolean;
}

/** GET /api/reviews/product/{productId} */
export interface ReviewAggregate {
  averageRating: number | null;
  totalReviews: number;
  ratingDistribution: Record<number, number>;
  reviews: ReviewPageResponse<ReviewDTO>;
}

/** GET /api/reviews/eligibility/{productId} */
export interface ReviewEligibility {
  purchased: boolean;
  existingReview: ReviewDTO | null;
}
