package com.saidelhabhab.productservice.dto;

import lombok.Data;

/**
 * Sent by inventory-service (never by admins directly) whenever a stock row
 * changes, so Product/ProductVariant.quantity is a mirror of
 * inventory-service's quantityAvailable rather than a second, independently
 * editable source of truth. variantId is null for simple (non-variant)
 * products.
 */
@Data
public class ProductQuantitySyncRequest {

    private Long variantId;

    private Integer quantityAvailable;
}
