package com.saidelhabhab.orderservice.dto;

import lombok.Data;

import java.util.UUID;

@Data
public class AddressDTO {

    private UUID id;

    private String fullName;

    private String phone;

    private String addressLine1;

    private String addressLine2;

    private String city;

    private String state;

    private String postalCode;

    private String country;

    private boolean isDefault;
}
