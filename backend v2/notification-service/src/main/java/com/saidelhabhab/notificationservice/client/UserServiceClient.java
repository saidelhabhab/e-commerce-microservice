package com.saidelhabhab.notificationservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "USER-SERVICE")
public interface UserServiceClient {

    @GetMapping("/api/users/internal/resolve/{keycloakId}")
    CustomerRefDTO resolve(@PathVariable("keycloakId") String keycloakId);
}
