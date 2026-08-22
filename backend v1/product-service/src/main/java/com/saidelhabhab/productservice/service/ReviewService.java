package com.saidelhabhab.productservice.service;

import com.saidelhabhab.productservice.client.OrderClient;
import com.saidelhabhab.productservice.dto.PageResponse;
import com.saidelhabhab.productservice.dto.ReviewDTO;
import com.saidelhabhab.productservice.dto.ReviewEligibilityResponse;
import com.saidelhabhab.productservice.dto.ReviewRequest;
import com.saidelhabhab.productservice.dto.ReviewResponse;
import com.saidelhabhab.productservice.entity.Product;
import com.saidelhabhab.productservice.entity.Review;
import com.saidelhabhab.productservice.exception.NotPurchasedException;
import com.saidelhabhab.productservice.exception.ProductNotFoundException;
import com.saidelhabhab.productservice.exception.ReviewNotFoundException;
import com.saidelhabhab.productservice.mapper.ReviewMapper;
import com.saidelhabhab.productservice.repository.ProductRepository;
import com.saidelhabhab.productservice.repository.ReviewRepository;
import com.saidelhabhab.productservice.security.CurrentCustomerResolver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReviewService {

    private final ReviewRepository repository;
    private final ProductRepository productRepository;
    private final ReviewMapper mapper;
    private final OrderClient orderClient;
    private final CurrentCustomerResolver customerResolver;
    private final CacheManager cacheManager;

    /**
     * Create, or — per spec — silently update if this customer already
     * reviewed this product. There's no "duplicate review" error response
     * anywhere: the DB's unique(product_id, customer_id) constraint exists
     * purely to stop a race between two concurrent requests, not as a path
     * a well-behaved single request should ever hit.
     */
    @Transactional
    public ReviewDTO create(Jwt jwt, ReviewRequest req) {

        if (req.getProductId() == null) {
            throw new IllegalArgumentException("productId is required");
        }

        UUID productId = req.getProductId();
        Product product = productRepository.findByProductId(productId)
                .orElseThrow(() -> new ProductNotFoundException(productId));

        UUID customerId = customerResolver.resolve(jwt);

        // Applies to every account regardless of role — an admin who never
        // bought the product can't review it either. No ROLE_ADMIN bypass.
        verifyPurchaseOrThrow(productId);

        Review review = repository.findByProductIdAndCustomerId(productId, customerId)
                .orElseGet(() -> Review.builder()
                        .productId(productId)
                        .customerId(customerId)
                        .build());

        review.setCustomerName(customerResolver.resolveDisplayName(jwt));
        review.setRating(req.getRating());
        review.setTitle(req.getTitle());
        review.setComment(req.getComment());
        review.setVerifiedPurchase(true);

        Review saved = repository.save(review);
        recalculateProductRating(product);
        evictProductCaches(productId);

        return mapper.toDto(saved);
    }

    @Transactional
    public ReviewDTO update(Jwt jwt, UUID reviewId, ReviewRequest req) {

        UUID customerId = customerResolver.resolve(jwt);

        Review review = repository.findByIdAndCustomerId(reviewId, customerId)
                .orElseThrow(() -> new ReviewNotFoundException(reviewId));

        review.setRating(req.getRating());
        review.setTitle(req.getTitle());
        review.setComment(req.getComment());

        Review saved = repository.save(review);
        recalculateProductRatingByProductId(review.getProductId());
        evictProductCaches(review.getProductId());

        return mapper.toDto(saved);
    }

    @Transactional
    public void delete(Jwt jwt, UUID reviewId) {

        UUID customerId = customerResolver.resolve(jwt);

        Review review = repository.findByIdAndCustomerId(reviewId, customerId)
                .orElseThrow(() -> new ReviewNotFoundException(reviewId));

        UUID productId = review.getProductId();
        repository.delete(review);
        recalculateProductRatingByProductId(productId);
        evictProductCaches(productId);
    }

    @Transactional(readOnly = true)
    public ReviewResponse getForProduct(UUID productId, int page, int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Review> result = repository.findByProductIdOrderByCreatedAtDesc(productId, pageable);

        return ReviewResponse.builder()
                .averageRating(round1(repository.averageRatingFor(productId)))
                .totalReviews(repository.countByProductId(productId))
                .ratingDistribution(buildDistribution(productId))
                .reviews(PageResponse.of(result.map(mapper::toDto)))
                .build();
    }

    @Transactional(readOnly = true)
    public ReviewEligibilityResponse getEligibility(Jwt jwt, UUID productId) {
        UUID customerId = customerResolver.resolve(jwt);
        boolean purchased = tryVerifyPurchase(productId);
        ReviewDTO existing = repository.findByProductIdAndCustomerId(productId, customerId)
                .map(mapper::toDto)
                .orElse(null);
        return new ReviewEligibilityResponse(purchased, existing);
    }

    // --- internals ---

    private void verifyPurchaseOrThrow(UUID productId) {
        if (!tryVerifyPurchase(productId)) {
            throw new NotPurchasedException();
        }
    }

    /**
     * Best-effort check, used by the informational eligibility endpoint:
     * if order-service is unreachable, report "not purchased" rather than
     * failing the whole page load — unlike verifyPurchaseOrThrow(), this
     * isn't gating a write, so there's nothing to fail closed against.
     */
    private boolean tryVerifyPurchase(UUID productId) {
        try {
            return Boolean.TRUE.equals(orderClient.verifyPurchase(productId).getData());
        } catch (Exception e) {
            log.warn("Purchase verification call to order-service failed for product {}", productId, e);
            return false;
        }
    }

    private void recalculateProductRatingByProductId(UUID productId) {
        productRepository.findByProductId(productId).ifPresent(this::recalculateProductRating);
    }

    private void recalculateProductRating(Product product) {
        UUID productId = product.getProductId();
        Double avg = repository.averageRatingFor(productId);
        long count = repository.countByProductId(productId);

        product.setAverageRating(avg != null ? round1(avg) : 0.0);
        product.setRatingCount((int) count);
        productRepository.save(product);
    }

    /**
     * Programmatic eviction rather than @CacheEvict: update()/delete() only
     * learn the productId *after* loading the review row, which @CacheEvict's
     * compile-time SpEL can't express against a method parameter. Going
     * through CacheManager directly also sidesteps Spring AOP's well-known
     * self-invocation gap (an @CacheEvict-annotated private/inner-class
     * method called via `this.` or `new` never actually proxies — it silently
     * no-ops), which a same-class annotated helper here would have hit.
     */
    private void evictProductCaches(UUID productId) {
        Cache productCache = cacheManager.getCache("product");
        if (productCache != null) {
            productCache.evict(productId);
        }
        Cache productsCache = cacheManager.getCache("products");
        if (productsCache != null) {
            productsCache.clear();
        }
    }

    public Map<Integer, Long> getRatingDistribution(UUID productId) {
        return buildDistribution(productId);
    }

    private Map<Integer, Long> buildDistribution(UUID productId) {
        Map<Integer, Long> distribution = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) {
            distribution.put(star, 0L);
        }
        repository.ratingDistributionFor(productId)
                .forEach(bucket -> distribution.put(bucket.getRating(), bucket.getTotal()));
        return distribution;
    }

    private Double round1(Double value) {
        if (value == null) return null;
        return Math.round(value * 10.0) / 10.0;
    }
}
