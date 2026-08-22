package com.saidelhabhab.orderservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class StockItemDTO {

    private UUID productId;
    private Long variantId;
    private Integer quantity;
    private String productName;
}
