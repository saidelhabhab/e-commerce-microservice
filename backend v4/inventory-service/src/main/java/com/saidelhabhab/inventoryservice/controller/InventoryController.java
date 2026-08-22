package com.saidelhabhab.inventoryservice.controller;

import com.saidelhabhab.inventoryservice.dto.InventoryRequestDTO;
import com.saidelhabhab.inventoryservice.dto.InventoryResponseDTO;
import com.saidelhabhab.inventoryservice.dto.StockItemDTO;
import com.saidelhabhab.inventoryservice.service.InventoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService service;

    // =========================
    // CREATE INVENTORY ROW
    // =========================
    @PostMapping("/create")
    public InventoryResponseDTO createInventory(
            @RequestParam UUID productId,
            @RequestParam(required = false) Long variantId
    ) {
        return service.createInventory(productId, variantId);
    }

    // =========================
    // ADD STOCK (IMPORTANT)
    // =========================
    @PostMapping("/add")
    public InventoryResponseDTO addStock(@RequestBody InventoryRequestDTO dto) {
        return service.addStock(dto);
    }

    // Used exclusively by product-service when seeding a brand-new
    // product/variant's initial stock. Does not call back into
    // product-service — see InventoryService#seedStock for why.
    @PostMapping("/seed")
    public InventoryResponseDTO seedStock(@RequestBody InventoryRequestDTO dto) {
        return service.seedStock(dto);
    }

    // =========================
    // RESERVE STOCK (ORDER)
    // =========================
    @PostMapping("/reserve")
    public void reserve(
            @RequestParam UUID productId,
            @RequestParam(required = false) Long variantId,
            @RequestParam Integer quantity
    ) {
        service.reserveStock(productId, variantId, quantity);
    }

    // =========================
    // RESERVE STOCK — WHOLE ORDER AT ONCE (ATOMIC)
    // =========================
    // Used by order-service. All lines are validated first; if any single
    // line can't be satisfied, NOTHING in the batch is reserved and a 400
    // with a per-line breakdown is returned instead. This is what
    // prevents the previous overselling / phantom-stock bug where a
    // partially-failed order still mutated inventory for lines that
    // shouldn't have been touched.
    @PostMapping("/reserve-batch")
    public List<InventoryResponseDTO> reserveBatch(@RequestBody List<StockItemDTO> items) {
        return service.reserveBatch(items);
    }

    // =========================
    // CONFIRM ORDER
    // =========================
    @PostMapping("/confirm")
    public void confirm(
            @RequestParam UUID productId,
            @RequestParam(required = false) Long variantId,
            @RequestParam Integer quantity
    ) {
        service.confirmStock(productId, variantId, quantity);
    }

    @PostMapping("/confirm-batch")
    public List<InventoryResponseDTO> confirmBatch(@RequestBody List<StockItemDTO> items) {
        return service.confirmBatch(items);
    }

    // =========================
    // RELEASE STOCK (ROLLBACK)
    // =========================
    @PostMapping("/release")
    public void release(
            @RequestParam UUID productId,
            @RequestParam(required = false) Long variantId,
            @RequestParam Integer quantity
    ) {
        service.releaseStock(productId, variantId, quantity);
    }

    @PostMapping("/release-batch")
    public List<InventoryResponseDTO> releaseBatch(@RequestBody List<StockItemDTO> items) {
        return service.releaseBatch(items);
    }

    // =========================
    // GET ONE
    // =========================
    @GetMapping
    public InventoryResponseDTO getInventory(
            @RequestParam UUID productId,
            @RequestParam(required = false) Long variantId
    ) {
        return service.getInventory(productId, variantId);
    }

    // =========================
    // GET ALL
    // =========================
    @GetMapping("/all")
    public List<InventoryResponseDTO> getAll() {
        return service.getAll();
    }

    // =========================
    // GET BY PRODUCT
    // =========================
    @GetMapping("/product/{productId}")
    public List<InventoryResponseDTO> getByProductId(@PathVariable UUID productId) {
        return service.getByProductId(productId);
    }
}