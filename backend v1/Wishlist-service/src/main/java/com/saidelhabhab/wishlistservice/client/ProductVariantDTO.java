package com.saidelhabhab.wishlistservice.client;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class ProductVariantDTO {

    private Long id;
    private String name;
    private BigDecimal price;
}