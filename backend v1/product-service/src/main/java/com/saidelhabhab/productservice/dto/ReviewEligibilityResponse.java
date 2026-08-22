package com.saidelhabhab.productservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * GET /api/reviews/eligibility/{productId} — lets the frontend decide
 * whether to show the write-review form (and whether it should be a
 * fresh form or pre-filled for editing) *before* the customer tries to
 * submit, rather than only finding out via a 403 on POST.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReviewEligibilityResponse {
    private boolean purchased;
    /** null if this customer hasn't reviewed this product yet. */
    private ReviewDTO existingReview;
}
