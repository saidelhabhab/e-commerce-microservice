package com.saidelhabhab.orderservice.service;

import com.saidelhabhab.orderservice.client.InventoryClient;
import com.saidelhabhab.orderservice.client.ProductClient;
import com.saidelhabhab.orderservice.dto.OrderItemDTO;
import com.saidelhabhab.orderservice.dto.OrderRequestDTO;
import com.saidelhabhab.orderservice.dto.OrderResponseDTO;
import com.saidelhabhab.orderservice.dto.ProductDTO;
import com.saidelhabhab.orderservice.dto.StockErrorDTO;
import com.saidelhabhab.orderservice.entity.Order;
import com.saidelhabhab.orderservice.exception.InsufficientStockException;
import com.saidelhabhab.orderservice.kafka.OrderEventPublisher;
import com.saidelhabhab.orderservice.mapper.OrderMapper;
import com.saidelhabhab.orderservice.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceCreateTest {

    @Mock private OrderRepository repository;
    @Mock private ProductClient productClient;
    @Mock private InventoryClient inventoryClient;
    @Mock private OrderMapper mapper;
    @Mock private OrderEventPublisher publisher;

    @InjectMocks
    private OrderService orderService;

    @Test
    void create_whenNotificationPublishFails_orderIsStillCreatedSuccessfully() {
        // Regression test: publisher.sendNotification() used to be called
        // inside the same try block as stock reservation, so a Kafka producer
        // hiccup (e.g. cold-start "Node disconnected") threw, which rolled
        // back the reservation and failed order creation entirely — even
        // though the order itself had nothing wrong with it.
        UUID productId = UUID.randomUUID();
        UUID customerId = UUID.randomUUID();

        ProductDTO product = new ProductDTO();
        product.setProductId(productId);
        product.setName("Test Phone");
        product.setPrice(BigDecimal.valueOf(100));
        product.setHasVariants(false);

        when(productClient.getProductById(productId)).thenReturn(product);
        doNothing().when(inventoryClient).reserveBatch(anyList());

        when(repository.save(any(Order.class))).thenAnswer(invocation -> {
            Order order = invocation.getArgument(0);
            order.setOrderId(UUID.randomUUID());
            return order;
        });

        OrderResponseDTO expectedResponse = new OrderResponseDTO();
        when(mapper.toDto(any(Order.class))).thenReturn(expectedResponse);

        doThrow(new RuntimeException("Node -1 disconnected"))
                .when(publisher).sendNotification(any());

        OrderItemDTO item = new OrderItemDTO();
        item.setProductId(productId);
        item.setQuantity(1);

        OrderRequestDTO request = new OrderRequestDTO();
        request.setItems(List.of(item));

        OrderResponseDTO result = orderService.create(customerId, request);

        assertThat(result).isSameAs(expectedResponse);
        verify(repository, times(1)).save(any(Order.class));
        // The compensating rollback path must NOT have run — the order
        // itself was created fine, only the notification failed.
        verify(inventoryClient, never()).releaseBatch(anyList());
    }

    @Test
    void create_whenInventoryReportsInsufficientStock_neverPersistsOrderAndPropagatesStructuredError() {
        // Regression test for the reported bug: when reservation fails
        // because requested quantity exceeds available stock, the order
        // must never be persisted, and no compensating release call should
        // be made (nothing was ever reserved to begin with).
        UUID productId = UUID.randomUUID();
        UUID customerId = UUID.randomUUID();

        ProductDTO product = new ProductDTO();
        product.setProductId(productId);
        product.setName("Samsung Galaxy S25");
        product.setPrice(BigDecimal.valueOf(999));
        product.setHasVariants(false);

        when(productClient.getProductById(productId)).thenReturn(product);

        StockErrorDTO error = StockErrorDTO.builder()
                .productId(productId)
                .productName("Samsung Galaxy S25")
                .requested(25)
                .available(20)
                .message("Only 20 items are available for Samsung Galaxy S25.")
                .build();

        doThrow(new InsufficientStockException(List.of(error)))
                .when(inventoryClient).reserveBatch(anyList());

        OrderItemDTO item = new OrderItemDTO();
        item.setProductId(productId);
        item.setQuantity(25);

        OrderRequestDTO request = new OrderRequestDTO();
        request.setItems(List.of(item));

        assertThatThrownBy(() -> orderService.create(customerId, request))
                .isInstanceOf(InsufficientStockException.class)
                .satisfies(ex -> {
                    InsufficientStockException stockEx = (InsufficientStockException) ex;
                    assertThat(stockEx.getErrors()).hasSize(1);
                    assertThat(stockEx.getErrors().get(0).getAvailable()).isEqualTo(20);
                });

        verify(repository, never()).save(any(Order.class));
        // Nothing was reserved, so nothing should be released either — this
        // is exactly the call that used to fabricate stock (20 + 25 = 45)
        // in the old implementation.
        verify(inventoryClient, never()).releaseBatch(anyList());
    }
}
