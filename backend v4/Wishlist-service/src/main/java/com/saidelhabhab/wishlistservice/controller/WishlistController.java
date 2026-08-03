package com.saidelhabhab.wishlistservice.controller;

import com.saidelhabhab.wishlistservice.dto.WishlistRequestDTO;
import com.saidelhabhab.wishlistservice.dto.WishlistResponseDTO;
import com.saidelhabhab.wishlistservice.security.CurrentCustomerResolver;
import com.saidelhabhab.wishlistservice.service.WishlistService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/wishlist")
@RequiredArgsConstructor
public class WishlistController {

    private final WishlistService service;
    private final CurrentCustomerResolver customerResolver;

    @PostMapping
    public WishlistResponseDTO add(@AuthenticationPrincipal Jwt jwt, @RequestBody WishlistRequestDTO dto) {
        UUID customerId = customerResolver.resolve(jwt);
        return service.add(customerId, dto);
    }

    @GetMapping("/me")
    public List<WishlistResponseDTO> getMine(@AuthenticationPrincipal Jwt jwt) {
        UUID customerId = customerResolver.resolve(jwt);
        return service.get(customerId);
    }

    @DeleteMapping("/{id}")
    public void remove(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        UUID customerId = customerResolver.resolve(jwt);
        service.remove(customerId, id);
    }

    @DeleteMapping("/clear")
    public void clear(@AuthenticationPrincipal Jwt jwt) {
        UUID customerId = customerResolver.resolve(jwt);
        service.clear(customerId);
    }
}
