package com.saidelhabhab.userservice.controller;

import com.saidelhabhab.userservice.dto.AddressDTO;
import com.saidelhabhab.userservice.service.AddressService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Internal, service-to-service only — order-service calls this via Feign to
 * fetch and validate the shipping address chosen at checkout, then snapshots
 * it onto the Order. Same trust model as InternalUserController: not meant
 * to be reachable from the browser, excluded from gateway's public routes,
 * permitAll here only because gateway-level enforcement isn't active in this
 * local setup (should be network-restricted in a real deployment).
 */
@RestController
@RequestMapping("/api/users/internal/addresses")
@RequiredArgsConstructor
public class InternalAddressController {

    private final AddressService addressService;

    @GetMapping("/{customerId}/{addressId}")
    public AddressDTO get(@PathVariable UUID customerId, @PathVariable UUID addressId) {
        return addressService.getForOrderSnapshot(customerId, addressId);
    }
}
