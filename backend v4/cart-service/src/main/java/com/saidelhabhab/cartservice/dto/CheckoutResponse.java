package com.saidelhabhab.cartservice.dto;

import lombok.Data;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Data
public class CheckoutResponse {
    private UUID cartId;
    private String status;


}