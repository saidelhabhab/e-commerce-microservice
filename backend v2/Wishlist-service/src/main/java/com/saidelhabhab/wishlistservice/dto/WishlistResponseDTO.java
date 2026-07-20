package com.saidelhabhab.wishlistservice.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
public class WishlistResponseDTO {
    private Long id;
    private UUID customerId;
    private UUID productId;
    private String productName;
    private BigDecimal price;
    private LocalDateTime createdAt;
}