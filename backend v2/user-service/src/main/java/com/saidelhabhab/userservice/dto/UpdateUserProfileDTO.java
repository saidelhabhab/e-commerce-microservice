package com.saidelhabhab.userservice.dto;

import lombok.Data;

@Data
public class UpdateUserProfileDTO {

    private String username;

    private String firstName;

    private String lastName;

    private String phone;

    private String address;
}