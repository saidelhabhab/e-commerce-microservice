package com.saidelhabhab.orderservice.client;

import com.saidelhabhab.orderservice.dto.AddressDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

// contextId is required here because UserServiceClient already registers a
// Feign client for name = "USER-SERVICE" — without a distinct contextId,
// Spring Cloud OpenFeign would fail to start with a duplicate bean error.
@FeignClient(name = "USER-SERVICE", contextId = "addressClient")
public interface AddressClient {

    @GetMapping("/api/users/internal/addresses/{customerId}/{addressId}")
    AddressDTO getAddress(@PathVariable("customerId") UUID customerId, @PathVariable("addressId") UUID addressId);
}
