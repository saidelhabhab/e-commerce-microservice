package com.saidelhabhab.inventoryservice.exception;

/**
 * Thrown when inventory-service successfully changes its own stock rows but
 * cannot propagate the new quantity to product-service (network error, 5xx,
 * etc). Letting this escape the @Transactional method rolls back the local
 * inventory change too, so the two services never drift apart: either both
 * sides move together, or neither does.
 */
public class ProductSyncException extends RuntimeException {
    public ProductSyncException(String message, Throwable cause) {
        super(message, cause);
    }
}
