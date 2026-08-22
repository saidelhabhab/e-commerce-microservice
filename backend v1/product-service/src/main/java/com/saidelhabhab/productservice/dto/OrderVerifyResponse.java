package com.saidelhabhab.productservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Mirrors order-service's ApiResponse<Boolean> shape for
 * GET /api/orders/verify-purchase/{productId} — same pattern as
 * InventoryRequestDTO/InventoryResponseDTO already used for the
 * inventory-service Feign client: each service keeps its own small copy
 * of the other service's response shape rather than sharing a library.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderVerifyResponse {
    private boolean success;
    private String message;
    private Boolean data;
}
