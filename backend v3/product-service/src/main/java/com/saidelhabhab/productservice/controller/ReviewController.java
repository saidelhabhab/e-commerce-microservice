package com.saidelhabhab.productservice.controller;

import com.saidelhabhab.productservice.dto.ReviewDTO;
import com.saidelhabhab.productservice.dto.ReviewEligibilityResponse;
import com.saidelhabhab.productservice.dto.ReviewRequest;
import com.saidelhabhab.productservice.dto.ReviewResponse;
import com.saidelhabhab.productservice.service.ReviewService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
@Validated
public class ReviewController {

    private final ReviewService service;

    @PostMapping
    public ResponseEntity<ReviewDTO> create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ReviewRequest req) {
        return ResponseEntity.ok(service.create(jwt, req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ReviewDTO> update(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @Valid @RequestBody ReviewRequest req) {
        return ResponseEntity.ok(service.update(jwt, id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        service.delete(jwt, id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/eligibility/{productId}")
    public ResponseEntity<ReviewEligibilityResponse> getEligibility(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID productId) {
        return ResponseEntity.ok(service.getEligibility(jwt, productId));
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<ReviewResponse> getForProduct(
            @PathVariable UUID productId,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) @Max(50) int size) {
        return ResponseEntity.ok(service.getForProduct(productId, page, size));
    }
}
