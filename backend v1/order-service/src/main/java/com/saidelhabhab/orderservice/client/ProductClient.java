package com.saidelhabhab.orderservice.client;

import com.saidelhabhab.orderservice.dto.ProductDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.UUID;

@FeignClient(name = "PRODUCT-SERVICE")
public interface ProductClient {

    @GetMapping("/api/products/{productId}")
    ProductDTO getProductById(@PathVariable UUID productId);

    @PutMapping("/api/products/{productId}/decrease-stock")
    void decreaseStock(
            @PathVariable UUID productId,
            @RequestParam(required = false) Long variantId,
            @RequestParam int quantity
    );

    // Keeps Product.salesCount in sync — called once an order is confirmed
    // paid, not on creation, so a cancelled/unpaid reservation never counts.
    @PostMapping("/api/products/{productId}/stats/sales")
    void recordSale(@PathVariable UUID productId, @RequestParam("quantity") int quantity);
}