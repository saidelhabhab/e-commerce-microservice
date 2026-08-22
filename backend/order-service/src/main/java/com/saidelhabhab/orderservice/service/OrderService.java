package com.saidelhabhab.orderservice.service;

import com.saidelhabhab.commonevents.EventType;
import com.saidelhabhab.commonevents.NotificationEvent;
import com.saidelhabhab.orderservice.client.AddressClient;
import com.saidelhabhab.orderservice.client.InventoryClient;
import com.saidelhabhab.orderservice.client.ProductClient;
import com.saidelhabhab.orderservice.dto.AddressDTO;
import com.saidelhabhab.orderservice.dto.OrderItemDTO;
import com.saidelhabhab.orderservice.dto.OrderRequestDTO;
import com.saidelhabhab.orderservice.dto.OrderResponseDTO;
import com.saidelhabhab.orderservice.dto.ProductDTO;
import com.saidelhabhab.orderservice.dto.StockItemDTO;
import com.saidelhabhab.orderservice.entity.Order;
import com.saidelhabhab.orderservice.entity.OrderItem;
import com.saidelhabhab.orderservice.enums.DeliveryStatus;
import com.saidelhabhab.orderservice.enums.OrderStatus;
import com.saidelhabhab.orderservice.exception.ProductUnavailableException;
import com.saidelhabhab.orderservice.kafka.OrderEventPublisher;
import com.saidelhabhab.orderservice.mapper.OrderMapper;
import com.saidelhabhab.orderservice.repository.OrderRepository;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    // Order statuses that count as an actual completed purchase — used to
    // gate "verified purchase" reviews in product-service.
    private static final List<OrderStatus> PURCHASED_STATUSES =
            List.of(OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.DELIVERED);

    private final OrderRepository repository;
    private final ProductClient productClient;
    private final InventoryClient inventoryClient;
    private final AddressClient addressClient;
    private final OrderMapper mapper;
    private final OrderEventPublisher publisher;

    @Transactional
    public OrderResponseDTO create(UUID customerId, OrderRequestDTO dto) {

        if (dto.getItems() == null || dto.getItems().isEmpty()) {
            throw new RuntimeException("items required");
        }

        Order order = new Order();
        order.setCustomerId(customerId);

        // ---- Step 0: resolve + snapshot the shipping address first. ----
        // Fails fast, before any product/inventory calls, so a bad address
        // never leaves stock reserved. Mirrors how item price/name are
        // fetched authoritatively from product-service rather than trusted
        // from the client — the address is fetched from user-service and
        // scoped to this customerId, so one customer can never snapshot
        // another customer's saved address by guessing its id.
        if (dto.getAddressId() != null) {
            applyShippingAddress(order, customerId, dto.getAddressId());
        }

        // ---- Step 1: resolve product + price for every line first. ----
        // No inventory is touched yet — this only reads product-service.
        List<OrderItem> items = new ArrayList<>();
        List<StockItemDTO> stockRequest = new ArrayList<>();

        for (OrderItemDTO i : dto.getItems()) {

            ProductDTO product = productClient.getProductById(i.getProductId());

            if (product == null) {
                throw new ProductUnavailableException(i.getProductId());
            }

            BigDecimal price;

            if (!product.isHasVariants()) {
                i.setVariantId(null);
                price = product.getPrice();
            } else {
                if (i.getVariantId() == null) {
                    throw new RuntimeException("variant required");
                }

                price = product.getVariants()
                        .stream()
                        .filter(v -> Objects.equals(v.getId(), i.getVariantId()))
                        .findFirst()
                        .orElseThrow(() -> new RuntimeException("variant not found"))
                        .getPrice();
            }

            OrderItem item = new OrderItem();
            item.setProductId(i.getProductId());
            item.setVariantId(i.getVariantId());
            item.setQuantity(i.getQuantity());
            item.setPrice(price);
            item.setTotal(price.multiply(BigDecimal.valueOf(i.getQuantity())));
            item.setProductName(product.getName());
            item.setOrder(order);

            items.add(item);
            stockRequest.add(new StockItemDTO(i.getProductId(), i.getVariantId(), i.getQuantity(), product.getName()));
        }

        // ---- Step 2: reserve the WHOLE order atomically, in one call. ----
        // inventory-service checks every line before touching anything — if
        // any line is short, this throws InsufficientStockException and
        // NOTHING has been reserved, so there is nothing to compensate for
        // here. This replaces the old per-item loop that reserved lines one
        // at a time and, on failure partway through, "rolled back" by
        // releasing every line in the request — including ones that were
        // never actually reserved, which is what inflated inventory.
        inventoryClient.reserveBatch(stockRequest);

        try {
            order.setItems(items);

            order.setTotalAmount(
                    items.stream()
                            .map(OrderItem::getTotal)
                            .reduce(BigDecimal.ZERO, BigDecimal::add)
            );

            order.setStatus(OrderStatus.RESERVED);

            Order saved = repository.save(order);

            // Best-effort: a notification pipeline hiccup (e.g. Kafka producer
            // still warming up) must never roll back an order that was
            // otherwise created successfully and has real stock reserved.
            try {
                publisher.sendNotification(
                        NotificationEvent.builder()
                                .eventType(EventType.ORDER_CREATED)
                                .orderId(saved.getOrderId())
                                .customerId(saved.getCustomerId())
                                .email("saidmullerlover@gmail.com")
                                .title("Commande créée")
                                .message("Votre commande a été créée avec succès")
                                .build()
                );
            } catch (Exception notifyEx) {
                log.warn("Failed to publish ORDER_CREATED notification for order {} — order was still created.",
                        saved.getOrderId(), notifyEx);
            }

            OrderResponseDTO dtos = mapper.toDto(saved);
            dto.setItems(
                    saved.getItems()
                            .stream()
                            .map(mapper::toItemDto)
                            .toList()
            );
            return dtos;

        } catch (Exception e) {

            // Reservation DID succeed at this point (Step 2 above), so if
            // anything after it fails (e.g. the order couldn't be
            // persisted), that reservation must be released — for exactly
            // the lines we actually reserved, no more and no less.
            try {
                inventoryClient.releaseBatch(stockRequest);
            } catch (Exception releaseEx) {
                log.error("Order creation failed AND compensating stock release also failed for customer {} — " +
                        "stock for {} may be stuck reserved and needs manual reconciliation.",
                        customerId, stockRequest, releaseEx);
            }

            throw new RuntimeException("Order creation failed: " + e.getMessage());
        }
    }

    @Transactional
    public void confirmOrder(UUID orderId) {

        Order order = repository.findByOrderId(orderId)
                .orElseThrow(() -> new RuntimeException("order not found"));

        inventoryClient.confirmBatch(toStockItems(order));

        order.setStatus(OrderStatus.PAID);

        order.getItems().forEach(i -> {
            try {
                productClient.recordSale(i.getProductId(), i.getQuantity());
            } catch (Exception ex) {
                log.warn("Failed to record sale ({} units) for product {} on order {} — order was still confirmed.",
                        i.getQuantity(), i.getProductId(), order.getOrderId(), ex);
            }
        });

        publisher.sendNotification(

                NotificationEvent.builder()
                        .eventType(EventType.ORDER_PAID)
                        .orderId(order.getOrderId())
                        .customerId(order.getCustomerId())
                        .email("saidmullerlover@gmail.com")
                        .title("Paiement confirmé")
                        .message("Votre paiement a été confirmé")
                        .build()
        );
    }

    @Transactional
    public void cancelOrder(UUID orderId) {

        Order order = repository.findByOrderId(orderId)
                .orElseThrow(() -> new RuntimeException("order not found"));

        if (order.getStatus() == OrderStatus.CANCELLED) {
            return;
        }

        inventoryClient.releaseBatch(toStockItems(order));

        order.setStatus(OrderStatus.CANCELLED);

        publisher.sendNotification(

                NotificationEvent.builder()
                        .eventType(EventType.ORDER_CANCELLED)
                        .orderId(order.getOrderId())
                        .customerId(order.getCustomerId())
                        .email("saidmullerlover@gmail.com")
                        .title("Commande annulée")
                        .message("Votre commande a été annulée")
                        .build()
        );
    }

    @Transactional(readOnly = true)
    public List<OrderResponseDTO> getAllOrders() {

        return repository.findAll()
                .stream()
                .map(mapper::toDto)
                .toList();
    }


    @Transactional(readOnly = true)
    public List<OrderResponseDTO> getAllOrders(int page, int size) {

        Pageable pageable = PageRequest.of(page, size);

        return repository.findAll(pageable)
                .stream()
                .map(mapper::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponseDTO getOrderById(UUID orderId) {

        Order order = repository.findByOrderId(orderId)
                .orElseThrow(() -> new RuntimeException("order not found"));

        return mapper.toDto(order);
    }

    @Transactional(readOnly = true)
    public List<OrderResponseDTO> getOrdersByCustomer(UUID customerId) {

        return repository.findByCustomerId(customerId)
                .stream()
                .map(mapper::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public boolean hasPurchased(UUID customerId, UUID productId) {
        return repository.existsPurchase(customerId, productId, PURCHASED_STATUSES);
    }


    @Transactional
    public void shipOrder(UUID orderId) {

        Order order = repository.findByOrderId(orderId)
                .orElseThrow(() -> new RuntimeException("order not found"));

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new RuntimeException("Cannot ship cancelled order");
        }

        requireStatus(order, OrderStatus.PAID,
                "Order must be PAID before shipping");

        order.setStatus(OrderStatus.SHIPPED);
        // delivery state
        order.setDeliveryStatus(DeliveryStatus.IN_TRANSIT);

        publisher.sendNotification(

                NotificationEvent.builder()
                        .eventType(EventType.ORDER_SHIPPED)
                        .orderId(order.getOrderId())
                        .customerId(order.getCustomerId())
                        .email("saidmullerlover@gmail.com")
                        .title("Commande expédiée")
                        .message("Votre commande est en cours de livraison")
                        .build()
        );
    }

    @Transactional
    public void deliverOrder(UUID orderId) {

        Order order = repository.findByOrderId(orderId)
                .orElseThrow(() -> new RuntimeException("order not found"));

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new RuntimeException("Cannot deliver cancelled order");
        }

        requireStatus(order, OrderStatus.SHIPPED,
                "Order must be SHIPPED before delivery");

        if (order.getDeliveryStatus() != DeliveryStatus.IN_TRANSIT) {
            throw new RuntimeException("Order must be IN_TRANSIT before delivery");
        }

        order.setStatus(OrderStatus.DELIVERED);
        order.setDeliveryStatus(DeliveryStatus.DELIVERED);

        publisher.sendNotification(

                NotificationEvent.builder()
                        .eventType(EventType.ORDER_DELIVERED)
                        .orderId(order.getOrderId())
                        .customerId(order.getCustomerId())
                        .email("saidmullerlover@gmail.com")
                        .title("Commande livrée")
                        .message("Votre commande a été livrée")
                        .build()
        );
    }

    private void applyShippingAddress(Order order, UUID customerId, UUID addressId) {

        AddressDTO address;
        try {
            address = addressClient.getAddress(customerId, addressId);
        } catch (FeignException.NotFound e) {
            throw new RuntimeException("Selected shipping address was not found");
        }

        order.setShippingFullName(address.getFullName());
        order.setShippingPhone(address.getPhone());
        order.setShippingAddressLine1(address.getAddressLine1());
        order.setShippingAddressLine2(address.getAddressLine2());
        order.setShippingCity(address.getCity());
        order.setShippingState(address.getState());
        order.setShippingPostalCode(address.getPostalCode());
        order.setShippingCountry(address.getCountry());
    }

    private void requireStatus(Order order, OrderStatus expected, String message) {
        if (order.getStatus() != expected) {
            throw new RuntimeException(message);
        }
    }

    private List<StockItemDTO> toStockItems(Order order) {
        return order.getItems().stream()
                .map(i -> new StockItemDTO(i.getProductId(), i.getVariantId(), i.getQuantity(), i.getProductName()))
                .toList();
    }

    // ================= ADMIN DASHBOARD =================

    private static final java.util.Set<OrderStatus> REVENUE_STATUSES = java.util.Set.of(
            OrderStatus.CREATED, OrderStatus.RESERVED, OrderStatus.CONFIRMED,
            OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.DELIVERED
    );

    @Transactional(readOnly = true)
    public com.saidelhabhab.orderservice.dto.DashboardSummaryDTO.Summary getDashboardSummary(int days) {

        List<Order> orders = repository.findAllWithItems();

        java.time.LocalDate today = java.time.LocalDate.now();
        java.time.LocalDate from = today.minusDays(Math.max(days, 1) - 1L);

        List<Order> counted = orders.stream()
                .filter(o -> REVENUE_STATUSES.contains(o.getStatus()))
                .toList();

        long todayOrders = counted.stream()
                .filter(o -> o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().isEqual(today))
                .count();

        BigDecimal todayRevenue = counted.stream()
                .filter(o -> o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().isEqual(today))
                .map(Order::getTotalAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalRevenue = counted.stream()
                .map(Order::getTotalAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Daily series over the requested window
        java.util.Map<java.time.LocalDate, List<Order>> byDay = counted.stream()
                .filter(o -> o.getCreatedAt() != null && !o.getCreatedAt().toLocalDate().isBefore(from))
                .collect(java.util.stream.Collectors.groupingBy(o -> o.getCreatedAt().toLocalDate()));

        List<com.saidelhabhab.orderservice.dto.DashboardSummaryDTO.DailyStat> dailySeries = new ArrayList<>();
        for (java.time.LocalDate d = from; !d.isAfter(today); d = d.plusDays(1)) {
            List<Order> dayOrders = byDay.getOrDefault(d, List.of());
            BigDecimal dayRevenue = dayOrders.stream()
                    .map(Order::getTotalAmount)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            dailySeries.add(new com.saidelhabhab.orderservice.dto.DashboardSummaryDTO.DailyStat(
                    d, dayOrders.size(), dayRevenue));
        }

        // Top products by quantity sold, using the productName snapshot on each order item
        java.util.Map<UUID, com.saidelhabhab.orderservice.dto.DashboardSummaryDTO.TopProduct> topMap = new java.util.LinkedHashMap<>();
        for (Order o : counted) {
            if (o.getItems() == null) continue;
            for (OrderItem item : o.getItems()) {
                topMap.compute(item.getProductId(), (id, existing) -> {
                    BigDecimal lineRevenue = item.getTotal() != null ? item.getTotal() : BigDecimal.ZERO;
                    if (existing == null) {
                        return new com.saidelhabhab.orderservice.dto.DashboardSummaryDTO.TopProduct(
                                id, item.getProductName(), item.getQuantity(), lineRevenue);
                    }
                    existing.setQuantitySold(existing.getQuantitySold() + item.getQuantity());
                    existing.setRevenue(existing.getRevenue().add(lineRevenue));
                    return existing;
                });
            }
        }

        List<com.saidelhabhab.orderservice.dto.DashboardSummaryDTO.TopProduct> topProducts = topMap.values().stream()
                .sorted((a, b) -> Long.compare(b.getQuantitySold(), a.getQuantitySold()))
                .limit(5)
                .toList();

        List<OrderResponseDTO> recentOrders = orders.stream()
                .sorted((a, b) -> {
                    if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
                    return b.getCreatedAt().compareTo(a.getCreatedAt());
                })
                .limit(5)
                .map(mapper::toDto)
                .toList();

        return new com.saidelhabhab.orderservice.dto.DashboardSummaryDTO.Summary(
                todayOrders, todayRevenue, counted.size(), totalRevenue, dailySeries, topProducts, recentOrders);
    }
}