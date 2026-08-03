package com.saidelhabhab.productservice.exception;

public class ProductImageNotFoundException extends RuntimeException {

    public ProductImageNotFoundException(Long imageId) {
        super("Product image not found: " + imageId);
    }
}
