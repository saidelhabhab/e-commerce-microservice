package com.saidelhabhab.productservice.client;

import com.saidelhabhab.productservice.dto.OrderVerifyResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

// No customerId param — order-service resolves the caller from the JWT
// itself (same as its /api/orders/me), and FeignAuthConfig forwards that
// JWT on this call, so it's always checking the actual signed-in shopper.
@FeignClient(name = "ORDER-SERVICE")
public interface OrderClient {

    @GetMapping("/api/orders/verify-purchase/{productId}")
    OrderVerifyResponse verifyPurchase(@PathVariable("productId") UUID productId);
}
