package com.saidelhabhab.cartservice.dto;

import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
public class CartDTO  implements Serializable {

    private static final long serialVersionUID = 1L;


    private UUID id;
    private UUID customerId;
    private String status;

    private LocalDateTime expiresAt;

    private List<CartItemDTO> items;
}