package com.saidelhabhab.inventoryservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

/**
 * One line of a batch stock operation (reserve/confirm/release).
 * {@code productName} is optional and only used to build a readable
 * {@link StockErrorDTO#getMessage()} — inventory-service does not own
 * product names, so callers (order-service) may pass it through from
 * data they already fetched from product-service. If absent, the
 * generated message simply omits the product name.
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class StockItemDTO {

    private UUID productId;
    private Long variantId;
    private Integer quantity;
    private String productName;
}
