package com.saidelhabhab.userservice.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class ApiError {

    private boolean success;
    private String message;
    private String error;
    private LocalDateTime timestamp;
}