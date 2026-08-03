package com.saidelhabhab.orderservice.config;

import com.saidelhabhab.orderservice.dto.ApiErrorResponse;
import com.saidelhabhab.orderservice.dto.ApiResponse;
import com.saidelhabhab.orderservice.exception.InsufficientStockException;
import com.saidelhabhab.orderservice.exception.InventoryNotFoundException;
import com.saidelhabhab.orderservice.exception.ProductUnavailableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    // The contract the Angular checkout screen renders per-product errors
    // from — carries the exact "Only 20 items are available for X." detail
    // that came all the way from inventory-service.
    @ExceptionHandler(InsufficientStockException.class)
    public ResponseEntity<ApiErrorResponse> handleInsufficientStock(InsufficientStockException ex) {
        return ResponseEntity
                .badRequest()
                .body(ApiErrorResponse.builder()
                        .success(false)
                        .message("Insufficient stock")
                        .errors(ex.getErrors())
                        .build());
    }

    @ExceptionHandler(InventoryNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleInventoryNotFound(InventoryNotFoundException ex) {
        return ResponseEntity
                .status(404)
                .body(new ApiResponse<>(false, ex.getMessage(), null));
    }

    @ExceptionHandler(ProductUnavailableException.class)
    public ResponseEntity<ApiResponse<Void>> handleProductUnavailable(ProductUnavailableException ex) {
        return ResponseEntity
                .status(409)
                .body(new ApiResponse<>(false, ex.getMessage(), null));
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ApiResponse<Void>> handleRuntime(RuntimeException ex) {

        return ResponseEntity
                .badRequest()
                .body(new ApiResponse<>(false, ex.getMessage(), null));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGeneric(Exception ex) {
        log.error("Unhandled exception in order-service", ex);
        return ResponseEntity
                .status(500)
                .body(new ApiResponse<>(false, "Internal server error", null));
    }
}
