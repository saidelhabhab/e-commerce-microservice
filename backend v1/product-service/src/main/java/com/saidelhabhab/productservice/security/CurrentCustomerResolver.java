package com.saidelhabhab.productservice.security;

import com.saidelhabhab.productservice.client.UserServiceClient;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Same role as notification-service's / order-service's resolver of the
 * same name: exchanges the JWT "sub" claim for the canonical customerId
 * before it touches review business logic.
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

    /**
     * Display name for the review snapshot. Standard OIDC claims from
     * Keycloak — no extra service call needed since user-service's
     * internal/resolve endpoint doesn't expose name fields.
     */
    public String resolveDisplayName(Jwt jwt) {
        String given = jwt.getClaimAsString("given_name");
        String family = jwt.getClaimAsString("family_name");
        String full = ((given != null ? given : "") + " " + (family != null ? family : "")).trim();
        if (!full.isBlank()) return full;

        String preferredUsername = jwt.getClaimAsString("preferred_username");
        if (preferredUsername != null && !preferredUsername.isBlank()) return preferredUsername;

        String email = jwt.getClaimAsString("email");
        return email != null ? email : "Customer";
    }
}
