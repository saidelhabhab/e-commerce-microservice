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
    @PostMapping("/api/inventory/add")
    InventoryResponseDTO addStock(@RequestBody InventoryRequestDTO dto);

}