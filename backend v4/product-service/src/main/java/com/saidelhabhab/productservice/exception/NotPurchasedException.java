package com.saidelhabhab.productservice.exception;

public class NotPurchasedException extends RuntimeException {
    public NotPurchasedException() {
        super("You can only review purchased products.");
    }
}
