package com.saidelhabhab.inventoryservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.UUID;

@FeignClient(name = "PRODUCT-SERVICE")
public interface ProductClient {

    @PatchMapping("/api/products/{productId}/inventory-sync")
    void syncQuantity(@PathVariable("productId") UUID productId, @RequestBody ProductQuantitySyncRequest body);

    class ProductQuantitySyncRequest {
        public Long variantId;
        public Integer quantityAvailable;

        public ProductQuantitySyncRequest() {
        }

        public ProductQuantitySyncRequest(Long variantId, Integer quantityAvailable) {
            this.variantId = variantId;
            this.quantityAvailable = quantityAvailable;
        }
    }
}
