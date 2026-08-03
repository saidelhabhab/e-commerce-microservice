package com.saidelhabhab.cartservice.dto;

import lombok.Data;

import java.util.UUID;

@Data
public class AddToCartRequest {
    private UUID productId;
    private Long variantId;
    private Integer quantity;
}
