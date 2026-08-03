package com.saidelhabhab.productservice.controller;

import com.saidelhabhab.productservice.dto.ProductImageRequestDTO;
import com.saidelhabhab.productservice.dto.ProductRequestDTO;
import com.saidelhabhab.productservice.dto.ProductResponseDTO;
import com.saidelhabhab.productservice.enums.ProductStatus;
import com.saidelhabhab.productservice.enums.ProductVisibility;
import com.saidelhabhab.productservice.service.ProductService;
import com.saidelhabhab.productservice.storage.ImageStorageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private static final String PRODUCT_IMAGES_SUBFOLDER = "products";

    private final ProductService service;
    private final ImageStorageService imageStorageService;

    // JSON — images (if any) arrive as already-hosted URLs. Unchanged.
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ProductResponseDTO> create(@Valid @RequestBody ProductRequestDTO dto) {
        return ResponseEntity.ok(service.create(dto));
    }

    // MULTIPART — real files alongside the product JSON, in one request.
    // Same URL as above; Spring dispatches by Content-Type so the JSON
    // endpoint is untouched. Uploads each file, builds the same
    // ProductImageRequestDTO list the JSON API already accepts, then
    // delegates to the exact same service.create(dto) — no separate
    // "multipart" code path inside ProductService to keep in sync.
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProductResponseDTO> createWithFiles(
            @RequestPart("product") ProductRequestDTO dto,
            @RequestPart(value = "files", required = false) List<MultipartFile> files) {

        if (files != null && !files.isEmpty()) {
            List<ProductImageRequestDTO> images = new ArrayList<>();
            for (int i = 0; i < files.size(); i++) {
                String url = imageStorageService.store(files.get(i), PRODUCT_IMAGES_SUBFOLDER);
                ProductImageRequestDTO imageDto = new ProductImageRequestDTO();
                imageDto.setImageUrl(url);
                imageDto.setDisplayOrder(i);
                imageDto.setPrimary(i == 0);
                images.add(imageDto);
            }
            dto.setImages(images);
        }

        return ResponseEntity.ok(service.create(dto));
    }

    @GetMapping
    public ResponseEntity<List<ProductResponseDTO>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductResponseDTO> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProductResponseDTO> update(
            @PathVariable UUID id,
            @RequestBody ProductRequestDTO dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    // =========================
    // STATUS / VISIBILITY (admin)
    // =========================

    @PatchMapping("/{id}/status")
    public ResponseEntity<ProductResponseDTO> updateStatus(
            @PathVariable UUID id,
            @RequestParam ProductStatus status) {
        return ResponseEntity.ok(service.updateStatus(id, status));
    }

    @PatchMapping("/{id}/visibility")
    public ResponseEntity<ProductResponseDTO> updateVisibility(
            @PathVariable UUID id,
            @RequestParam ProductVisibility visibility) {
        return ResponseEntity.ok(service.updateVisibility(id, visibility));
    }

    // =========================
    // STATISTICS
    // =========================
    // /view is called whenever a shopper opens a product's detail page.
    // The /stats/* endpoints are meant to be called by cart-service,
    // Wishlist-service and order-service when those actions happen — wiring
    // those callers up is a separate follow-up (see ProductService notes).

    @PostMapping("/{id}/view")
    public ResponseEntity<Void> incrementViews(@PathVariable UUID id) {
        service.incrementViews(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/stats/wishlist")
    public ResponseEntity<Void> adjustWishlistCount(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "1") int delta) {
        service.adjustWishlistCount(id, delta);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/stats/cart")
    public ResponseEntity<Void> adjustCartCount(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "1") int delta) {
        service.adjustCartCount(id, delta);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/stats/sales")
    public ResponseEntity<Void> recordSale(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "1") int quantity) {
        service.recordSale(id, quantity);
        return ResponseEntity.noContent().build();
    }

    // =========================
    // INVENTORY SYNC (called by inventory-service only)
    // =========================
    // inventory-service is the source of truth for sellable quantity.
    // Every reserve / confirm / release / admin stock-add there calls this
    // endpoint in the same request so Product/Variant.quantity — which the
    // storefront reads for "Available: N" and out-of-stock badges — never
    // drifts from what inventory-service actually has on hand.
    @PatchMapping("/{id}/inventory-sync")
    public ResponseEntity<Void> syncQuantityFromInventory(
            @PathVariable UUID id,
            @RequestBody com.saidelhabhab.productservice.dto.ProductQuantitySyncRequest dto) {
        service.syncQuantityFromInventory(id, dto.getVariantId(), dto.getQuantityAvailable());
        return ResponseEntity.noContent().build();
    }
}
