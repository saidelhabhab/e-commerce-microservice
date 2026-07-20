package com.saidelhabhab.notificationservice.controller;

import com.saidelhabhab.notificationservice.dto.NotificationDTO;
import com.saidelhabhab.notificationservice.security.CurrentCustomerResolver;
import com.saidelhabhab.notificationservice.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;
    private final CurrentCustomerResolver customerResolver;

    @GetMapping("/me")
    public ResponseEntity<List<NotificationDTO>> getMine(@AuthenticationPrincipal Jwt jwt) {
        UUID customerId = customerResolver.resolve(jwt);
        return ResponseEntity.ok(service.getByCustomer(customerId));
    }
}
