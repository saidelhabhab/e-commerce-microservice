package com.saidelhabhab.cartservice.client;

import com.saidelhabhab.cartservice.dto.ProductDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@FeignClient(name = "PRODUCT-SERVICE")
public interface ProductClient {

    @GetMapping("/api/products/{id}")
    ProductDTO getProduct(@PathVariable UUID id);

    // Keeps Product.cartCount in sync with how many active carts contain it.
    @PostMapping("/api/products/{id}/stats/cart")
    void adjustCartCount(@PathVariable UUID id, @RequestParam("delta") int delta);
}