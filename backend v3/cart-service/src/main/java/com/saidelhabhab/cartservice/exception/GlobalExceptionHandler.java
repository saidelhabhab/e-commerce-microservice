package com.saidelhabhab.cartservice.exception;

import com.saidelhabhab.cartservice.dto.ApiError;
import feign.FeignException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    // FeignException covers every failure calling another microservice
    // (user-service down, not yet registered with Eureka, timeout,
    // connection refused, 5xx from the other side, etc). None of that is
    // the caller's fault, so it must never come back as a 400 — a 400 here
    // was actively misleading: the browser console would show "Bad
    // Request" for what was really "a downstream service is unreachable
    // right now", making this exact class of bug much harder to diagnose
    // than it needed to be (see FeignException.NotFound below for the one
    // deliberate exception to this: that one really is translated into a
    // client-actionable business message).
    @ExceptionHandler(FeignException.class)
    public ResponseEntity<ApiError> handleFeign(FeignException ex) {
        log.warn("Downstream service call failed: {}", ex.getMessage());

        ApiError error = ApiError.builder()
                .success(false)
                .message("A service this request depends on is temporarily unavailable. Please try again.")
                .error(ex.getMessage())
                .timestamp(LocalDateTime.now())
                .build();

        return ResponseEntity
                .status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(error);
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ApiError> handleRuntime(RuntimeException ex) {

        ApiError error = ApiError.builder()
                .success(false)
                .message("Error occurred")
                .error(ex.getMessage())
                .timestamp(LocalDateTime.now())
                .build();

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(error);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleGeneric(Exception ex) {

        ApiError error = ApiError.builder()
                .success(false)
                .message("Internal server error")
                .error(ex.getMessage())
                .timestamp(LocalDateTime.now())
                .build();

        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(error);
    }
}