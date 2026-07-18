package com.saidelhabhab.wishlistservice.client;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
public class ProductDTO {
    private UUID id;
    private String name;
    private BigDecimal price;
    private List<ProductVariantDTO> variants; // 🔥 add this


}