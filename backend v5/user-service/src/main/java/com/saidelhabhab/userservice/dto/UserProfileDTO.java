package com.saidelhabhab.userservice.dto;

import lombok.Data;

import java.util.UUID;

@Data
public class UserProfileDTO {

    private UUID id;

    private String keycloakId;

    private String username;

    private String email;

    private String firstName;

    private String lastName;

    private String phone;

    private String address;
}