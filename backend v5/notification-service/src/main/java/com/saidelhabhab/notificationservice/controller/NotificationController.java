package com.saidelhabhab.notificationservice.controller;

import com.saidelhabhab.notificationservice.dto.ApiResponse;
import com.saidelhabhab.notificationservice.dto.NotificationDTO;
import com.saidelhabhab.notificationservice.dto.PageResponse;
import com.saidelhabhab.notificationservice.dto.UnreadCountDTO;
import com.saidelhabhab.notificationservice.security.CurrentCustomerResolver;
import com.saidelhabhab.notificationservice.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Validated
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Notifications", description = "Customer notification inbox — every account, including admins, only sees its own notifications")
public class NotificationController {

    private final NotificationService service;
    private final CurrentCustomerResolver customerResolver;

    @Operation(summary = "List my notifications", description = "Newest first. Optional ?read=true|false filter.")
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<PageResponse<NotificationDTO>>> getMine(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @Parameter(description = "Filter to only-read or only-unread; omit for all")
            @RequestParam(required = false) Boolean read) {

        UUID customerId = customerResolver.resolve(jwt);
        return ResponseEntity.ok(new ApiResponse<>(true, null, service.getMine(customerId, read, page, size)));
    }

    @Operation(summary = "Unread notification count, for the header badge")
    @GetMapping("/me/unread-count")
    public ResponseEntity<ApiResponse<UnreadCountDTO>> unreadCount(@AuthenticationPrincipal Jwt jwt) {

        UUID customerId = customerResolver.resolve(jwt);
        return ResponseEntity.ok(new ApiResponse<>(true, null, new UnreadCountDTO(service.unreadCount(customerId))));
    }

    @Operation(summary = "Mark one of my notifications as read")
    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse<NotificationDTO>> markAsRead(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {

        UUID customerId = customerResolver.resolve(jwt);
        return ResponseEntity.ok(new ApiResponse<>(true, "Notification marked as read", service.markAsRead(id, customerId)));
    }

    @Operation(summary = "Mark all of my notifications as read")
    @PatchMapping("/me/read-all")
    public ResponseEntity<ApiResponse<Void>> markAllAsRead(@AuthenticationPrincipal Jwt jwt) {

        UUID customerId = customerResolver.resolve(jwt);
        int updated = service.markAllAsRead(customerId);
        return ResponseEntity.ok(new ApiResponse<>(true, updated + " notification(s) marked as read", null));
    }

    @Operation(summary = "Delete one of my notifications")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {

        UUID customerId = customerResolver.resolve(jwt);
        service.delete(id, customerId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Notification deleted", null));
    }

    // NOTE: DELETE /me and DELETE /{id} look ambiguous but aren't — Spring's
    // path matcher always prefers the literal "/me" segment over the "/{id}"
    // template, the same way GET /api/orders/page beats GET /api/orders/*
    // in order-service's SecurityConfig. "/me" can never be parsed as an id.
    @Operation(summary = "Delete all of my notifications")
    @DeleteMapping("/me")
    public ResponseEntity<ApiResponse<Void>> deleteAll(@AuthenticationPrincipal Jwt jwt) {

        UUID customerId = customerResolver.resolve(jwt);
        service.deleteAllMine(customerId);
        return ResponseEntity.ok(new ApiResponse<>(true, "All notifications deleted", null));
    }
}
