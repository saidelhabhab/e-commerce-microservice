package com.saidelhabhab.wishlistservice.dto;

import lombok.Data;

import java.util.UUID;

@Data
public class WishlistRequestDTO {
    private UUID productId;
    private Long variantId;
}
