package com.saidelhabhab.wishlistservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.UUID;

@FeignClient(name = "PRODUCT-SERVICE")
public interface ProductClient {

    @GetMapping("/api/products/{id}")
    ProductDTO getProductById(@PathVariable UUID id);

    // Keeps Product.wishlistCount in sync with actual wishlist adds/removes.
    @PostMapping("/api/products/{id}/stats/wishlist")
    void adjustWishlistCount(@PathVariable UUID id, @RequestParam("delta") int delta);
}