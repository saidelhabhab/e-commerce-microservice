package com.saidelhabhab.productservice.controller;

import com.saidelhabhab.productservice.dto.ProductImageDTO;
import com.saidelhabhab.productservice.dto.ProductImageRequestDTO;
import com.saidelhabhab.productservice.dto.ReorderImagesRequestDTO;
import com.saidelhabhab.productservice.service.ProductImageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/products/{productId}/images")
@RequiredArgsConstructor
public class ProductImageController {

    private final ProductImageService service;

    @GetMapping
    public ResponseEntity<List<ProductImageDTO>> list(@PathVariable UUID productId) {
        return ResponseEntity.ok(service.list(productId));
    }

    // =========================
    // JSON — image already hosted somewhere (external URL, or a URL
    // returned by a prior upload). Unchanged from before.
    // =========================

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ProductImageDTO> add(
            @PathVariable UUID productId,
            @Valid @RequestBody ProductImageRequestDTO dto) {
        return ResponseEntity.ok(service.add(productId, dto));
    }

    @PutMapping(value = "/{imageId}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ProductImageDTO> update(
            @PathVariable UUID productId,
            @PathVariable Long imageId,
            @Valid @RequestBody ProductImageRequestDTO dto) {
        return ResponseEntity.ok(service.update(productId, imageId, dto));
    }

    // =========================
    // MULTIPART — real file upload. Same URLs as the JSON endpoints above;
    // Spring dispatches by Content-Type, so existing JSON callers are
    // completely unaffected by these being added.
    // =========================

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProductImageDTO> upload(
            @PathVariable UUID productId,
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String altText,
            @RequestParam(required = false) Integer displayOrder,
            @RequestParam(defaultValue = "false") boolean isPrimary) {
        return ResponseEntity.ok(service.uploadNew(productId, file, altText, displayOrder, isPrimary));
    }

    @PutMapping(value = "/{imageId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProductImageDTO> replace(
            @PathVariable UUID productId,
            @PathVariable Long imageId,
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String altText,
            @RequestParam(required = false) Integer displayOrder,
            @RequestParam(defaultValue = "false") boolean isPrimary) {
        return ResponseEntity.ok(service.replaceWithFile(productId, imageId, file, altText, displayOrder, isPrimary));
    }

    @PutMapping("/{imageId}/primary")
    public ResponseEntity<ProductImageDTO> setPrimary(
            @PathVariable UUID productId,
            @PathVariable Long imageId) {
        return ResponseEntity.ok(service.setPrimary(productId, imageId));
    }

    @PutMapping("/reorder")
    public ResponseEntity<List<ProductImageDTO>> reorder(
            @PathVariable UUID productId,
            @Valid @RequestBody ReorderImagesRequestDTO dto) {
        return ResponseEntity.ok(service.reorder(productId, dto.getImageIds()));
    }

    @DeleteMapping("/{imageId}")
    public ResponseEntity<Void> delete(
            @PathVariable UUID productId,
            @PathVariable Long imageId) {
        service.delete(productId, imageId);
        return ResponseEntity.noContent().build();
    }
}
