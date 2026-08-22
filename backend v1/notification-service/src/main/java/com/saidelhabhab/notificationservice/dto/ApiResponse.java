package com.saidelhabhab.notificationservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

/**
 * Response envelope, kept consistent with the same class in order-service
 * so the frontend can share one ApiResponse<T> model across services.
 */
@Data
@AllArgsConstructor
public class ApiResponse<T> {
    private boolean success;
    private String message;
    private T data;
}
