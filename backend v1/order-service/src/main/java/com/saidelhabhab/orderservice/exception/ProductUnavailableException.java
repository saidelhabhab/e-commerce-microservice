package com.saidelhabhab.orderservice.exception;

import java.util.UUID;

public class ProductUnavailableException extends RuntimeException {
    public ProductUnavailableException(UUID productId) {
        super("Product " + productId + " is not available for purchase.");
    }

    public ProductUnavailableException(String message) {
        super(message);
    }
}
