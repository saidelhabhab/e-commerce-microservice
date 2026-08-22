package com.saidelhabhab.orderservice.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;
import java.util.UUID;


@Getter
@Setter
public class OrderRequestDTO {
    private List<OrderItemDTO> items;

    // Id of the CustomerAddress (user-service) chosen at checkout. When
    // present, order-service fetches it authoritatively via AddressClient
    // and snapshots it onto the Order — same trust model as item price/name.
    // Left optional (not @NotNull) so orders can still be created without
    // one, preserving backward compatibility with existing callers/tests.
    private UUID addressId;
}
