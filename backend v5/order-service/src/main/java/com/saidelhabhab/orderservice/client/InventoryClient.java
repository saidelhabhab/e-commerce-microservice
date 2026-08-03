package com.saidelhabhab.orderservice.client;

import com.saidelhabhab.orderservice.config.InventoryClientFeignConfig;
import com.saidelhabhab.orderservice.dto.StockItemDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@FeignClient(name = "INVENTORY-SERVICE", configuration = InventoryClientFeignConfig.class)
public interface InventoryClient {

    // =========================
    // BATCH — used by OrderService.create()/cancelOrder()/confirmOrder().
    // All-or-nothing on the inventory-service side: if any line is short,
    // NOTHING in the batch gets reserved, and the 400 body is decoded by
    // InventoryFeignErrorDecoder into InsufficientStockException here.
    // =========================

    @PostMapping("/api/inventory/reserve-batch")
    void reserveBatch(@RequestBody List<StockItemDTO> items);

    @PostMapping("/api/inventory/confirm-batch")
    void confirmBatch(@RequestBody List<StockItemDTO> items);

    @PostMapping("/api/inventory/release-batch")
    void releaseBatch(@RequestBody List<StockItemDTO> items);

    // =========================
    // SINGLE-ITEM — kept for callers that only ever touch one SKU at a
    // time; internally these just wrap the batch call with a 1-element list
    // on the inventory-service side.
    // =========================

    @PostMapping("/api/inventory/reserve")
    void reserveStock(
            @RequestParam UUID productId,
            @RequestParam(required = false) Long variantId,
            @RequestParam Integer quantity
    );

    @PostMapping("/api/inventory/confirm")
    void confirmStock(
            @RequestParam UUID productId,
            @RequestParam(required = false) Long variantId,
            @RequestParam Integer quantity
    );

    @PostMapping("/api/inventory/release")
    void releaseStock(
            @RequestParam UUID productId,
            @RequestParam(required = false) Long variantId,
            @RequestParam Integer quantity
    );
}
