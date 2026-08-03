package com.saidelhabhab.orderservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

/**
 * Mirrors inventory-service's StockErrorDTO — decoded from its 400 response
 * body by InventoryFeignErrorDecoder so the Angular checkout screen gets
 * the exact same "Only 20 items are available for Samsung Galaxy S25."
 * detail, unmodified, all the way from inventory-service through
 * order-service to the browser.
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
