package com.saidelhabhab.cartservice.service;

import com.saidelhabhab.cartservice.client.ProductClient;
import com.saidelhabhab.cartservice.dto.*;
import com.saidelhabhab.cartservice.entity.*;
import com.saidelhabhab.cartservice.enums.CartStatus;
import com.saidelhabhab.cartservice.mapper.CartMapper;
import com.saidelhabhab.cartservice.repository.CartRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.*;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class CartService {

    private final CartRepository repository;
    private final ProductClient productClient;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final CartMapper mapper;

    // ================= CART GET =================
    @Cacheable(value = "cart", key = "#customerId")
    public CartDTO getActiveCart(UUID customerId) {

        Cart cart = repository.findByCustomerIdAndStatus(customerId, CartStatus.ACTIVE)
                .orElseGet(() -> {
                    Cart c = Cart.builder()
                            .customerId(customerId)
                            .status(CartStatus.ACTIVE)
                            .createdAt(LocalDateTime.now())
                            .updatedAt(LocalDateTime.now())
                            .expiresAt(LocalDateTime.now().plusMinutes(30))
                            .items(new ArrayList<>())
                            .build();

                    return repository.save(c);
                });

        return mapper.toDto(cart);
    }

    // ================= ADD TO CART =================
    @Transactional
    @CacheEvict(value = "cart", key = "#customerId")
    public CartDTO addToCart(UUID customerId, AddToCartRequest request){

        Cart cart = repository.findByCustomerIdAndStatus(customerId, CartStatus.ACTIVE)
                .orElseGet(() -> {
                    Cart c = Cart.builder()
                            .customerId(customerId)
                            .status(CartStatus.ACTIVE)
                            .createdAt(LocalDateTime.now())
                            .updatedAt(LocalDateTime.now())
                            .expiresAt(LocalDateTime.now().plusMinutes(30))
                            .items(new ArrayList<>())
                            .build();
                    return repository.save(c);
                });

        var product = productClient.getProduct(request.getProductId());

        BigDecimal price;

        if(product.isHasVariants()) {

            ProductVariantDTO variant = product.getVariants()
                    .stream()
                    .filter(v ->
                            Objects.equals(
                                    v.getId(),
                                    request.getVariantId()
                            )
                    )
                    .findFirst()
                    .orElseThrow(() ->
                            new RuntimeException("Variant not found"));

            price = variant.getPrice();

        } else {

            request.setVariantId(null);
            price = product.getPrice();
        }

        Optional<CartItem> existingItem = cart.getItems().stream()
                .filter(i ->
                        i.getProductId().equals(request.getProductId()) &&
                                Objects.equals(i.getVariantId(), request.getVariantId())
                )
                .findFirst();

        if (existingItem.isPresent()) {
            // 🔥 MERGE quantity
            CartItem item = existingItem.get();
            item.setQuantity(item.getQuantity() + request.getQuantity());
        } else {
            CartItem item = CartItem.builder()
                    .productId(request.getProductId())
                    .variantId(request.getVariantId())
                    .quantity(request.getQuantity())
                    .price(price)
                    .cart(cart)
                    .build();

            cart.getItems().add(item);

            // cartCount tracks how many active carts contain this product,
            // not units — only bump it when the product is newly added.
            adjustCartStat(request.getProductId(), 1);
        }

        cart.setUpdatedAt(LocalDateTime.now());

        return mapper.toDto(repository.save(cart));
    }

    // ================= CHECKOUT (MAIN FLOW) =================
    @Transactional
    @CacheEvict(value = "cart", key = "#customerId")
    public CheckoutResponse checkout(UUID customerId) {

        Cart cart = repository.findByCustomerIdAndStatus(customerId, CartStatus.ACTIVE)
                .orElseThrow(() -> new RuntimeException("Cart not found"));

        if (cart.getItems().isEmpty()) {
            throw new RuntimeException("Cart empty");
        }

        cart.setStatus(CartStatus.CHECKED_OUT);

        Map<String, Object> event = new HashMap<>();
        event.put("cartId", cart.getId());
        event.put("customerId", cart.getCustomerId());
        event.put("items", cart.getItems());

        kafkaTemplate.send("cart-checkout-events", event);

        repository.save(cart);

        CheckoutResponse response = new CheckoutResponse();
        response.setCartId(cart.getId());
        response.setStatus("CHECKED_OUT");
        return response;
    }

    // ================= EXPIRE CART =================
    @Scheduled(fixedRate = 60000)
    public void expireCarts() {

        List<Cart> carts = repository.findAll();

        for (Cart c : carts) {
            if (c.getStatus() == CartStatus.ACTIVE &&
                    c.getExpiresAt().isBefore(LocalDateTime.now())) {

                c.setStatus(CartStatus.EXPIRED);
                repository.save(c);
            }
        }
    }

    @Transactional
    @CacheEvict(value = "cart", key = "#customerId")
    public CartDTO updateQuantity(UUID customerId, UpdateCartItemRequest request) {

        Cart cart = repository.findByCustomerIdAndStatus(customerId, CartStatus.ACTIVE)
                .orElseThrow(() -> new RuntimeException("Cart not found"));

        CartItem item = cart.getItems().stream()
                .filter(i ->
                        i.getProductId().equals(request.getProductId()) &&
                                Objects.equals(i.getVariantId(), request.getVariantId())
                )
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Item not found"));

        // 🔥 update quantity
        item.setQuantity(request.getQuantity());

        cart.setUpdatedAt(LocalDateTime.now());

        return mapper.toDto(repository.save(cart));
    }

    @Transactional
    @CacheEvict(value = "cart", key = "#customerId")
    public CartDTO removeItem(UUID customerId, RemoveCartItemRequest request) {

        Cart cart = repository.findByCustomerIdAndStatus(customerId, CartStatus.ACTIVE)
                .orElseThrow(() -> new RuntimeException("Cart not found"));

        boolean removed = cart.getItems().removeIf(i ->
                i.getProductId().equals(request.getProductId()) &&
                        Objects.equals(i.getVariantId(), request.getVariantId())
        );

        if (!removed) {
            throw new RuntimeException("Item not found");
        }

        adjustCartStat(request.getProductId(), -1);

        // 🔥 IMPORTANT
        if (cart.getItems().isEmpty()) {
            cart.setStatus(CartStatus.EMPTY);
        }

        cart.setUpdatedAt(LocalDateTime.now());

        return mapper.toDto(repository.save(cart));
    }

    // Best-effort: a stats hiccup in product-service must never fail the
    // cart operation itself, which already succeeded on our side.
    private void adjustCartStat(UUID productId, int delta) {
        try {
            productClient.adjustCartCount(productId, delta);
        } catch (Exception ex) {
            log.warn("Failed to adjust cartCount ({}) for product {} — cart change was still applied.",
                    delta, productId, ex);
        }
    }
}
