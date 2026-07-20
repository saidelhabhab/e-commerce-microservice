package com.saidelhabhab.cartservice.controller;

import com.saidelhabhab.cartservice.dto.*;
import com.saidelhabhab.cartservice.security.CurrentCustomerResolver;
import com.saidelhabhab.cartservice.service.CartService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/carts")
@RequiredArgsConstructor
public class CartController {

    private final CartService service;
    private final CurrentCustomerResolver customerResolver;

    @PostMapping("/add")
    public ApiResponse<CartDTO> add(@AuthenticationPrincipal Jwt jwt, @RequestBody AddToCartRequest request) {

        UUID customerId = customerResolver.resolve(jwt);

        return ApiResponse.<CartDTO>builder()
                .success(true)
                .message("Item added")
                .data(service.addToCart(customerId, request))
                .build();
    }

    @PutMapping("/update-quantity")
    public ApiResponse<CartDTO> updateQty(@AuthenticationPrincipal Jwt jwt, @RequestBody UpdateCartItemRequest request) {

        UUID customerId = customerResolver.resolve(jwt);

        return ApiResponse.<CartDTO>builder()
                .success(true)
                .message("Quantity updated")
                .data(service.updateQuantity(customerId, request))
                .build();
    }

    @DeleteMapping("/remove")
    public ApiResponse<CartDTO> remove(@AuthenticationPrincipal Jwt jwt, @RequestBody RemoveCartItemRequest request) {

        UUID customerId = customerResolver.resolve(jwt);

        return ApiResponse.<CartDTO>builder()
                .success(true)
                .message("Removed")
                .data(service.removeItem(customerId, request))
                .build();
    }

    @GetMapping("/me")
    public ApiResponse<CartDTO> myCart(@AuthenticationPrincipal Jwt jwt) {

        UUID customerId = customerResolver.resolve(jwt);

        return ApiResponse.<CartDTO>builder()
                .success(true)
                .message("Cart fetched")
                .data(service.getActiveCart(customerId))
                .build();
    }

    @PostMapping("/checkout")
    public ApiResponse<CheckoutResponse> checkout(@AuthenticationPrincipal Jwt jwt) {

        UUID customerId = customerResolver.resolve(jwt);

        return ApiResponse.<CheckoutResponse>builder()
                .success(true)
                .message("Checkout successful")
                .data(service.checkout(customerId))
                .build();
    }
}
