package com.saidelhabhab.orderservice.mapper;

import com.saidelhabhab.orderservice.dto.*;
import com.saidelhabhab.orderservice.entity.*;
import com.saidelhabhab.orderservice.enums.OrderStatus;
import org.mapstruct.*;

import java.time.LocalDateTime;
import java.util.List;

@Mapper(componentModel = "spring")
public interface OrderMapper {

    // =========================
    // ORDER
    // =========================
    Order toEntity(OrderRequestDTO dto);

    // =====================
    // ORDER -> DTO
    // =====================
    @Mapping(source = "orderId", target = "orderId")
    @Mapping(source = "customerId", target = "customerId")
   @Mapping(source = "totalAmount", target = "totalAmount")
   @Mapping(source = "status", target = "status")
    @Mapping(source = "createdAt", target = "createdAt")
    @Mapping(source = "items", target = "items")
    @Mapping(source = "shippingFullName", target = "shippingFullName")
    @Mapping(source = "shippingPhone", target = "shippingPhone")
    @Mapping(source = "shippingAddressLine1", target = "shippingAddressLine1")
    @Mapping(source = "shippingAddressLine2", target = "shippingAddressLine2")
    @Mapping(source = "shippingCity", target = "shippingCity")
    @Mapping(source = "shippingState", target = "shippingState")
    @Mapping(source = "shippingPostalCode", target = "shippingPostalCode")
    @Mapping(source = "shippingCountry", target = "shippingCountry")
    OrderResponseDTO toDto(Order order);

    List<OrderResponseDTO> toDtoList(List<Order> orders);

    // =========================
    // ITEMS
    // =========================
    OrderItem toItemEntity(OrderItemDTO dto);

    @Mapping(source = "productId", target = "productId")
    @Mapping(source = "variantId", target = "variantId")
    @Mapping(source = "quantity", target = "quantity")
    OrderItemDTO toItemDto(OrderItem entity);

    List<OrderItemDTO> toItemDtoList(List<OrderItem> items);

    default String map(OrderStatus status) {
        return status == null ? null : status.name();
    }

    default String map(LocalDateTime value) {
        return value == null ? null : value.toString();
    }
}