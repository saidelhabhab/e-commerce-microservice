package com.saidelhabhab.userservice.exception;

import com.saidelhabhab.userservice.dto.ApiError;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.LocalDateTime;

/**
 * user-service previously had no exception handler at all, so any failure
 * — including "no user profile for this account yet" (the exact error
 * that turned out to be the root cause of every cart/wishlist 400/503
 * traced in this investigation) — fell through to Spring's default error
 * page with no structured body. That mattered doubly here: cart-service
 * and wishlist-service's FeignException handlers log/relay whatever body
 * they receive, so an opaque body upstream meant an opaque message
 * downstream too, everywhere a service depends on user-service.
 */
@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ApiError> handleRuntime(RuntimeException ex) {
        log.warn("user-service request failed: {}", ex.getMessage());

        ApiError error = ApiError.builder()
                .success(false)
                .message(ex.getMessage())
                .error(ex.getMessage())
                .timestamp(LocalDateTime.now())
                .build();

        // "User not found" / "no user profile yet" are both effectively
        // 404s from the caller's point of view (nothing to resolve), and
        // everything else in this service that throws a bare
        // RuntimeException today is a not-found-shaped lookup failure too
        // (findByKeycloakId(...).orElseThrow(...)). If that stops being
        // true as this service grows, split this into more specific
        // exception types rather than widening this handler's guess.
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(error);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleGeneric(Exception ex) {
        log.error("Unhandled exception in user-service", ex);

        ApiError error = ApiError.builder()
                .success(false)
                .message("Internal server error")
                .error(ex.getMessage())
                .timestamp(LocalDateTime.now())
                .build();

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error);
    }
}