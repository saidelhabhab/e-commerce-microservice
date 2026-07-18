package com.saidelhabhab.cartservice.dto;

import lombok.Data;
import java.util.UUID;

@Data
public class RemoveCartItemRequest {
    private UUID productId;
    private Long variantId;
}
