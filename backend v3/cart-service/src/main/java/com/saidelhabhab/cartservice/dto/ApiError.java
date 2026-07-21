package com.saidelhabhab.cartservice.dto;

import lombok.*;

import java.time.LocalDateTime;

@Data
@Builder
public class ApiError {

    private boolean success;
    private String message;
    private String error;
    private LocalDateTime timestamp;
}