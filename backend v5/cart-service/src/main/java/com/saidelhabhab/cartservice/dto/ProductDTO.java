package com.saidelhabhab.cartservice.dto;


import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
public class ProductDTO {
    private UUID id;
    private BigDecimal price;
    private UUID productId;
    private String name;

    // ✅ ADD THIS
    private int quantity;
    // (optional لكن مزيان)
    private int totalQuantity;
    private boolean hasVariants;
    private List<ProductVariantDTO> variants;
}