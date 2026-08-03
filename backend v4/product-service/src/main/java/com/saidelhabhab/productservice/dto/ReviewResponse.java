package com.saidelhabhab.productservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

/**
 * GET /api/reviews/product/{productId} — everything the product detail
 * page's review section needs in one round trip: the aggregate numbers for
 * the stars/progress-bar header, plus one page of the review list itself
 * (already newest-first, so page 0 doubles as "latest reviews").
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReviewResponse {
    private Double averageRating;
    private long totalReviews;
    /** Keys 1..5 (star value) → how many reviews have that rating. Always has all 5 keys, zero-filled. */
    private Map<Integer, Long> ratingDistribution;
    private PageResponse<ReviewDTO> reviews;
}
