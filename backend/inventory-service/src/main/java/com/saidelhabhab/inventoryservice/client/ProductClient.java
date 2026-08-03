package com.saidelhabhab.inventoryservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.UUID;

@FeignClient(name = "PRODUCT-SERVICE")
public interface ProductClient {

    // PUT, not PATCH: Feign's default client here runs on top of
    // java.net.HttpURLConnection, whose allowed-method whitelist does not
    // include PATCH — every call threw
    // "java.net.ProtocolException: Invalid HTTP method: PATCH" before it
    // ever left the JVM, which then correctly rolled back the local
    // inventory change (see ProductSyncException) and surfaced as a 503
    // on reserve-batch / addStock. Semantically this is still a full
    // replace-the-quantity operation, so PUT is the correct verb anyway.
    @PutMapping("/api/products/{productId}/inventory-sync")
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
