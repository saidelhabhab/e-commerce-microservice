package com.saidelhabhab.inventoryservice.exception;

import java.util.UUID;

public class InventoryNotFoundException extends RuntimeException {

    public InventoryNotFoundException(UUID productId, Long variantId) {
        super("Inventory not found for product " + productId
                + (variantId != null ? " / variant " + variantId : ""));
    }
}
