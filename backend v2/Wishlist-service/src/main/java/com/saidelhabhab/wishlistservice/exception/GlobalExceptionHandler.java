package com.saidelhabhab.wishlistservice.exception;

import com.saidelhabhab.wishlistservice.dto.ApiError;
import feign.FeignException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.LocalDateTime;

/**
 * Previously wishlist-service had no exception handler at all, so any
 * failure calling user-service (not yet registered with Eureka, down,
 * timing out, etc.) propagated as whatever bare status the servlet
 * container happened to produce, with no structured body for the Angular
 * error interceptor to read a message from. Mirrors cart-service's
 * handler: downstream/infra failures (FeignException) map to 503 with a
 * retry-friendly message, everything else falls through to 400/500.
 */
@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(FeignException.class)
    public ResponseEntity<ApiError> handleFeign(FeignException ex) {
        log.warn("Downstream service call failed: {}", ex.getMessage());

        ApiError error = ApiError.builder()
                .success(false)
                .message("A service this request depends on is temporarily unavailable. Please try again.")
                .error(ex.getMessage())
                .timestamp(LocalDateTime.now())
                .build();

        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(error);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiError> handleIllegalState(IllegalStateException ex) {
        ApiError error = ApiError.builder()
                .success(false)
                .message(ex.getMessage())
                .error(ex.getMessage())
                .timestamp(LocalDateTime.now())
                .build();

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ApiError> handleRuntime(RuntimeException ex) {
        ApiError error = ApiError.builder()
                .success(false)
                .message("Error occurred")
                .error(ex.getMessage())
                .timestamp(LocalDateTime.now())
                .build();

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleGeneric(Exception ex) {
        ApiError error = ApiError.builder()
                .success(false)
                .message("Internal server error")
                .error(ex.getMessage())
                .timestamp(LocalDateTime.now())
                .build();

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error);
    }
}