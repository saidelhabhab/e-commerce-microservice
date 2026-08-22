package com.saidelhabhab.productservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

// Copied from notification-service/order-service's client of the same
// name and shape — each service keeps its own thin copy rather than a
// shared library.
@FeignClient(name = "USER-SERVICE")
public interface UserServiceClient {

    @GetMapping("/api/users/internal/resolve/{keycloakId}")
    CustomerRefDTO resolve(@PathVariable("keycloakId") String keycloakId);
}
