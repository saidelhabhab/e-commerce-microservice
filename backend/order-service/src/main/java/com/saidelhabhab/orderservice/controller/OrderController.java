package com.saidelhabhab.orderservice.controller;

import com.saidelhabhab.orderservice.dto.ApiResponse;
import com.saidelhabhab.orderservice.dto.OrderRequestDTO;
import com.saidelhabhab.orderservice.dto.OrderResponseDTO;
import com.saidelhabhab.orderservice.security.CurrentCustomerResolver;
import com.saidelhabhab.orderservice.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService service;
    private final CurrentCustomerResolver customerResolver;

    @PostMapping
    public ResponseEntity<ApiResponse<OrderResponseDTO>> create(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody OrderRequestDTO dto
    ) {
        UUID customerId = customerResolver.resolve(jwt);
        OrderResponseDTO res = service.create(customerId, dto);
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Order created successfully", res)
        );
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<ApiResponse<Void>> confirm(@PathVariable UUID id) {
        service.confirmOrder(id);
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Order confirmed", null)
        );
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<Void>> cancel(@PathVariable UUID id) {
        service.cancelOrder(id);
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Order cancelled", null)
        );
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<OrderResponseDTO>>> getAllOrders() {
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Orders fetched", service.getAllOrders())
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderResponseDTO>> getOrderById(@PathVariable UUID id) {
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Order fetched", service.getOrderById(id))
        );
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<List<OrderResponseDTO>>> getMyOrders(@AuthenticationPrincipal Jwt jwt) {
        UUID customerId = customerResolver.resolve(jwt);
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Your orders fetched", service.getOrdersByCustomer(customerId))
        );
    }

    @GetMapping("/page")
    public ResponseEntity<ApiResponse<List<OrderResponseDTO>>> getAllOrdersPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Paged orders fetched", service.getAllOrders(page, size))
        );
    }

    @PostMapping("/{id}/ship")
    public ResponseEntity<ApiResponse<Void>> ship(@PathVariable UUID id) {
        service.shipOrder(id);
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Order shipped", null)
        );
    }

    @PostMapping("/{id}/deliver")
    public ResponseEntity<ApiResponse<Void>> deliver(@PathVariable UUID id) {
        service.deliverOrder(id);
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Order delivered", null)
        );
    }

    @GetMapping("/verify-purchase/{productId}")
    public ResponseEntity<ApiResponse<Boolean>> verifyPurchase(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID productId) {
        UUID customerId = customerResolver.resolve(jwt);
        boolean purchased = service.hasPurchased(customerId, productId);
        return ResponseEntity.ok(new ApiResponse<>(true, null, purchased));
    }

    @GetMapping("/admin/summary")
    public ResponseEntity<ApiResponse<com.saidelhabhab.orderservice.dto.DashboardSummaryDTO.Summary>> dashboardSummary(
            @RequestParam(defaultValue = "14") int days
    ) {
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Dashboard summary fetched", service.getDashboardSummary(days))
        );
    }
}
