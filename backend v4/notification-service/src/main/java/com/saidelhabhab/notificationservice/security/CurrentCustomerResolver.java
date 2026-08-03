package com.saidelhabhab.notificationservice.security;

import com.saidelhabhab.notificationservice.client.UserServiceClient;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Only user-service is allowed to know about Keycloak subjects. Everywhere
 * else in this service, the "sub" claim on the incoming JWT is exchanged
 * for the canonical customerId (UserProfile.id) through this resolver
 * before it touches any business logic.
 */
@Component
@RequiredArgsConstructor
public class CurrentCustomerResolver {

    private final UserServiceClient userServiceClient;

    public UUID resolve(Jwt jwt) {

        try {
            return userServiceClient.resolve(jwt.getSubject()).getId();
        } catch (FeignException.NotFound e) {
            throw new IllegalStateException(
                    "Your account isn't fully set up yet. Please sign in again to finish setup.");
        }
    }
}
