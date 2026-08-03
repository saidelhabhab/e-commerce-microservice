package com.saidelhabhab.orderservice.repository;

import com.saidelhabhab.orderservice.entity.Order;
import com.saidelhabhab.orderservice.enums.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByOrderId(UUID orderId);

    boolean existsByOrderId(UUID orderId);

    List<Order> findByCustomerId(UUID customerId);

    @Query("SELECT o FROM Order o JOIN FETCH o.items")
    List<Order> findAllWithItems();

    // Used by product-service (via Feign) to decide whether a customer is
    // allowed to review a product. Only orders that actually got paid for
    // count as a "purchase" — CREATED/RESERVED/CONFIRMED are still just a
    // checkout-in-progress, and CANCELLED/FAILED never became one.
    @Query("SELECT CASE WHEN COUNT(o) > 0 THEN true ELSE false END " +
            "FROM Order o JOIN o.items i " +
            "WHERE o.customerId = :customerId AND i.productId = :productId AND o.status IN :statuses")
    boolean existsPurchase(
            @Param("customerId") UUID customerId,
            @Param("productId") UUID productId,
            @Param("statuses") List<OrderStatus> statuses);
}