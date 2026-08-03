package com.saidelhabhab.orderservice.service;

import com.saidelhabhab.orderservice.client.InventoryClient;
import com.saidelhabhab.orderservice.client.ProductClient;
import com.saidelhabhab.orderservice.dto.OrderItemDTO;
import com.saidelhabhab.orderservice.dto.OrderRequestDTO;
import com.saidelhabhab.orderservice.dto.OrderResponseDTO;
import com.saidelhabhab.orderservice.dto.ProductDTO;
import com.saidelhabhab.orderservice.entity.Order;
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
        doNothing().when(inventoryClient).reserveStock(eq(productId), isNull(), eq(1));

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
        // The compensating rollback path must NOT have run.
        verify(inventoryClient, never()).releaseStock(any(), any(), any());
    }
}
