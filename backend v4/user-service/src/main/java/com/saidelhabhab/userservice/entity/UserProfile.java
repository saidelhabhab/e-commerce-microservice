package com.saidelhabhab.userservice.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfile {

    @Id
    @GeneratedValue
    private UUID id;

    private String keycloakId;

    private String username;

    private String email;

    private String firstName;

    private String lastName;

    private String phone;

    private String address;
}