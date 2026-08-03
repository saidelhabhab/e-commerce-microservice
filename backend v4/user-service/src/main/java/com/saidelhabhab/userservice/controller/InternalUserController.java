package com.saidelhabhab.userservice.controller;

import com.saidelhabhab.userservice.dto.CustomerRefDTO;
import com.saidelhabhab.userservice.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

/**
 * Internal, service-to-service only. Every other microservice (cart, order,
 * wishlist, notification) calls this via Feign to translate a Keycloak
 * subject ("sub" claim) into the canonical UserProfile.id, so that only
 * user-service ever has to know Keycloak exists.
 *
 * Not intended to be reachable from the browser. It's excluded from the
 * gateway's public route set (see api-gateway/application.yml) and permitAll
 * here only because gateway-level enforcement isn't active in this local
 * setup — in a real deployment this path should be network-restricted
 * (e.g. only reachable inside the cluster/VPC).
 */
@RestController
@RequestMapping("/api/users/internal")
@RequiredArgsConstructor
public class InternalUserController {

    private final UserService service;

    @GetMapping("/resolve/{keycloakId}")
    public CustomerRefDTO resolve(@PathVariable String keycloakId) {

        return service.resolveCustomerRef(keycloakId);
    }
}
