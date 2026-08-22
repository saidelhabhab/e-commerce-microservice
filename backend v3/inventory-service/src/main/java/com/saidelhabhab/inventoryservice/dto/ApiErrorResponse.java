package com.saidelhabhab.inventoryservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Structured business-error response body, e.g.:
 * <pre>
 * {
 *   "success": false,
 *   "message": "Insufficient stock",
 *   "errors": [
 *     { "productId": "...", "productName": "Samsung Galaxy S25",
 *       "variantId": null, "requested": 25, "available": 20,
 *       "message": "Only 20 items are available." }
 *   ]
 * }
 * </pre>
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ApiErrorResponse {

    private boolean success;
    private String message;
    private List<StockErrorDTO> errors;
}
