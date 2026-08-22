package com.saidelhabhab.productservice.client;

import com.saidelhabhab.productservice.dto.InventoryRequestDTO;
import com.saidelhabhab.productservice.dto.InventoryResponseDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@FeignClient(name = "INVENTORY-SERVICE")
public interface InventoryClient {


    @PostMapping("/api/inventory/create")
    InventoryResponseDTO createInventory(
            @RequestParam UUID productId,
            @RequestParam(required = false)
            Long variantId
    );

    // Seeds the actual stock number set on the product/variant at creation
    // time. createInventory() alone only opens a row at 0 — without this,
    // every freshly-created product is unorderable ("Not enough stock")
    // until someone manually adds stock later.
    //
    // Deliberately calls /seed, NOT /add: /add makes inventory-service call
    // back into product-service's own /inventory-sync endpoint to mirror
    // the new quantity — but product-service already set Product.quantity /
    // Variant.quantity from this same request a moment earlier, and that
    // callback would race the still-open transaction that's creating this
    // very product (the row isn't committed yet, so the callback finds
    // "product not found" and the whole seed gets rolled back). /seed
    // performs the exact same write with no callback.
    @PostMapping("/api/inventory/seed")
    InventoryResponseDTO seedStock(@RequestBody InventoryRequestDTO dto);

}