package com.saidelhabhab.cartservice.dto;

import lombok.Data;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.UUID;

@Data
public class CartItemDTO implements Serializable {

    private static final long serialVersionUID = 1L;
    private UUID productId;
    private Long variantId;
    private Integer quantity;
    private BigDecimal price;
}