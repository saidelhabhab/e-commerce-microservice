package com.saidelhabhab.inventoryservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

/**
 * Describes exactly which cart/order line could not be reserved and why.
 * Returned inside {@link ApiErrorResponse#getErrors()} so the caller (order-service,
 * and ultimately the Angular checkout screen) can show a precise, per-product
 * message instead of a generic "Bad Request".
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class StockErrorDTO {

    private UUID productId;
    private String productName;
    private Long variantId;
    private Integer requested;
    private Integer available;
    private String message;
}
