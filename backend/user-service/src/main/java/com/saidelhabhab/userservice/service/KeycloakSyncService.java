package com.saidelhabhab.userservice.service;

import lombok.RequiredArgsConstructor;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class KeycloakSyncService {

    private final Keycloak keycloak;

    private final String REALM = "ecommerce-realm";

    public void syncUser(
            String keycloakId,
            String username,
            String email,
            String firstName,
            String lastName
    ) {

        var realm = keycloak.realm(REALM);

        UserRepresentation user = realm.users()
                .get(keycloakId)
                .toRepresentation();

        user.setUsername(username);
        user.setEmail(email);
        user.setFirstName(firstName);
        user.setLastName(lastName);

        realm.users()
                .get(keycloakId)
                .update(user);
    }
}