package com.saidelhabhab.orderservice.client;

import lombok.Data;

import java.util.UUID;

@Data
public class CustomerRefDTO {

    private UUID id;

    private String keycloakId;
}
