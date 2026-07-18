package com.saidelhabhab.userservice.service;

import com.saidelhabhab.userservice.dto.RegisterRequestDTO;
import com.saidelhabhab.userservice.entity.UserProfile;
import com.saidelhabhab.userservice.repository.UserRepository;
import jakarta.ws.rs.core.Response;
import lombok.RequiredArgsConstructor;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.ClientResource;
import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class KeycloakUserService {

    private final Keycloak keycloak;

    private final String REALM = "ecommerce-realm";
    private final UserRepository repository;


    public void register(RegisterRequestDTO dto) {

        var realm = keycloak.realm(REALM);

        // 0. CHECK if user already exists by email

        List<UserRepresentation> usersByEmail =
                realm.users().search(null, null, null, dto.getEmail(), 0, 1);

        if (!usersByEmail.isEmpty()) {
            throw new RuntimeException("User already exists");
        }

        // 1. Create user
        UserRepresentation user = new UserRepresentation();
        user.setUsername(dto.getUsername());
        user.setEmail(dto.getEmail());
        user.setFirstName(dto.getFirstName());
        user.setLastName(dto.getLastName());
        user.setEnabled(true);

        // ❌ IMPORTANT: don't set emailVerified = true
        user.setEmailVerified(false);

        CredentialRepresentation credential = new CredentialRepresentation();
        credential.setType(CredentialRepresentation.PASSWORD);
        credential.setValue(dto.getPassword());
        credential.setTemporary(false);

        user.setCredentials(List.of(credential));

        Response response = realm.users().create(user);

        if (response.getStatus() != 201) {
            throw new RuntimeException("Keycloak create user failed: " + response.getStatus());
        }

        String userId = response.getLocation().getPath()
                .replaceAll(".*/([^/]+)$", "$1");

        String keycloakId =
                response.getLocation()
                        .getPath()
                        .replaceAll(".*/([^/]+)$", "$1");

        assignRoles(keycloakId);

        saveUserProfile(keycloakId, dto);

        // 2. SEND EMAIL VERIFY (correct way)
        realm.users()
                .get(userId)
                .sendVerifyEmail("ecommerce-client", "http://localhost:4200/*");

        // 3. assign roles
       // assignRoles(userId);
    }


    private void saveUserProfile(
            String keycloakId,
            RegisterRequestDTO dto
    ) {

        UserProfile profile =
                UserProfile.builder()
                        .keycloakId(keycloakId)
                        .username(dto.getUsername())
                        .email(dto.getEmail())
                        .firstName(dto.getFirstName())
                        .lastName(dto.getLastName())
                        .build();

        repository.save(profile);
    }

    private void assignRoles(String userId) {

        var realmResource = keycloak.realm(REALM);

        // ===== Realm Role =====
        RoleRepresentation userRole = realmResource
                .roles()
                .get("USER")
                .toRepresentation();

        realmResource.users()
                .get(userId)
                .roles()
                .realmLevel()
                .add(List.of(userRole));

        // ===== Client Role =====
        String clientId = realmResource.clients()
                .findByClientId("ecommerce-client")
                .get(0)
                .getId();

        ClientResource clientResource = realmResource.clients().get(clientId);

        RoleRepresentation clientRole = clientResource
                .roles()
                .get("client_user")
                .toRepresentation();

        realmResource.users()
                .get(userId)
                .roles()
                .clientLevel(clientId)
                .add(List.of(clientRole));
    }

}