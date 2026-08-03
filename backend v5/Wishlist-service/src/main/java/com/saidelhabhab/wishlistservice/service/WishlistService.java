package com.saidelhabhab.wishlistservice.service;

import com.saidelhabhab.wishlistservice.client.ProductClient;
import com.saidelhabhab.wishlistservice.dto.WishlistRequestDTO;
import com.saidelhabhab.wishlistservice.dto.WishlistResponseDTO;
import com.saidelhabhab.wishlistservice.entity.Wishlist;
import com.saidelhabhab.wishlistservice.mapper.WishlistMapper;
import com.saidelhabhab.wishlistservice.repository.WishlistRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class WishlistService {

    private final WishlistRepository repository;
    private final ProductClient productClient;
    private final WishlistMapper mapper;

    public WishlistResponseDTO add(UUID customerId, WishlistRequestDTO dto) {

        var product = productClient.getProductById(dto.getProductId());

        if (product == null) {
            throw new RuntimeException("Product not found");
        }

        boolean exists = repository
                .findByCustomerIdAndProductId(customerId, dto.getProductId())
                .isPresent();

        if (exists) {
            throw new RuntimeException("Already in wishlist");
        }

        Wishlist wishlist = Wishlist.builder()
                .customerId(customerId)
                .productId(dto.getProductId())
                .variantId(dto.getVariantId())
                .createdAt(LocalDateTime.now())
                .build();

        Wishlist saved = repository.save(wishlist);

        adjustWishlistStat(dto.getProductId(), 1);

        WishlistResponseDTO res = new WishlistResponseDTO();
        res.setId(saved.getId());
        res.setCustomerId(saved.getCustomerId());
        res.setProductId(saved.getProductId());
        res.setCreatedAt(saved.getCreatedAt());

        // 🔥 DEFAULT product data
        res.setProductName(product.getName());

        // 🔥 HANDLE VARIANT PRICE (IMPORTANT FIX)
        if (dto.getVariantId() != null && product.getVariants() != null) {

            var variant = product.getVariants()
                    .stream()
                    .filter(v -> v.getId().equals(dto.getVariantId()))
                    .findFirst()
                    .orElse(null);

            if (variant != null) {
                res.setPrice(variant.getPrice());
            } else {
                res.setPrice(product.getPrice());
            }

        } else {
            res.setPrice(product.getPrice());
        }

        return res;
    }

    public List<WishlistResponseDTO> get(UUID customerId) {

        var wishlists = repository.findByCustomerId(customerId);

        return wishlists.stream()
                .map(w -> toResponseOrNull(w))
                .filter(java.util.Objects::nonNull)
                .toList();
    }

    /**
     * Resolves one wishlist row against product-service. Returns null
     * (rather than throwing) when the product can't be resolved — a
     * deleted product or a transient Feign hiccup must not take down the
     * whole wishlist listing for one stale reference; the caller filters
     * nulls out.
     */
    private WishlistResponseDTO toResponseOrNull(Wishlist w) {
        try {
            var product = productClient.getProductById(w.getProductId());

            if (product == null) {
                log.warn("Wishlist item {} references product {} which no longer resolves — omitting it from the list.",
                        w.getId(), w.getProductId());
                return null;
            }

            WishlistResponseDTO dto = new WishlistResponseDTO();
            dto.setId(w.getId());
            dto.setCustomerId(w.getCustomerId());
            dto.setProductId(w.getProductId());
            dto.setCreatedAt(w.getCreatedAt());

            dto.setProductName(product.getName());

            // price logic (variant safe)
            dto.setPrice(product.getPrice());

            return dto;
        } catch (Exception ex) {
            log.warn("Failed to resolve product {} for wishlist item {} — omitting it from the list.",
                    w.getProductId(), w.getId(), ex);
            return null;
        }
    }

    public void remove(UUID customerId, Long id) {

        Wishlist item = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Wishlist item not found"));

        if (!item.getCustomerId().equals(customerId)) {
            throw new RuntimeException("This wishlist item does not belong to you");
        }

        repository.delete(item);

        adjustWishlistStat(item.getProductId(), -1);
    }

    public void clear(UUID customerId) {
        repository.findByCustomerId(customerId)
                .forEach(item -> {
                    repository.delete(item);
                    adjustWishlistStat(item.getProductId(), -1);
                });
    }

    // Best-effort: a stats hiccup in product-service must never fail the
    // wishlist operation itself, which already succeeded on our side.
    private void adjustWishlistStat(UUID productId, int delta) {
        try {
            productClient.adjustWishlistCount(productId, delta);
        } catch (Exception ex) {
            log.warn("Failed to adjust wishlistCount ({}) for product {} — wishlist change was still applied.",
                    delta, productId, ex);
        }
    }
}