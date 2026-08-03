package com.saidelhabhab.productservice.exception;

import java.util.UUID;

/** Also thrown for a review that exists but belongs to someone else — see NotificationNotFoundException in notification-service for the same fail-closed-as-404 reasoning. */
public class ReviewNotFoundException extends RuntimeException {
    public ReviewNotFoundException(UUID id) {
        super("Review not found: " + id);
    }
}
