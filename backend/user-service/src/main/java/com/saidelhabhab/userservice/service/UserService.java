package com.saidelhabhab.userservice.service;

import com.saidelhabhab.userservice.dto.UpdateUserProfileDTO;
import com.saidelhabhab.userservice.dto.UserProfileDTO;
import com.saidelhabhab.userservice.entity.UserProfile;
import com.saidelhabhab.userservice.mapper.UserMapper;
import com.saidelhabhab.userservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository repository;
    private final UserMapper mapper;
    private final KeycloakSyncService keycloakSyncService;

    public UserProfileDTO create(String keycloakId, String email) {

        if (repository.findByKeycloakId(keycloakId).isPresent()) {
            throw new RuntimeException("User already exists");
        }

        UserProfile user = UserProfile.builder()
                .keycloakId(keycloakId)
                .email(email)
                .build();

        return mapper.toDto(repository.save(user));
    }


    // Idempotent by design: the frontend calls this on every login (not
    // just the first one) and treats any failure as expected-and-ignored
    // — see callback.component.ts. That means throwing here on repeat
    // calls was indistinguishable, on the frontend, from a genuine
    // first-login failure (DB constraint violation, bad claims, etc):
    // both got silently swallowed, leaving the account permanently
    // unprovisioned with zero visible error. Returning the existing
    // profile instead of throwing closes off that entire failure class —
    // a repeat call is now actually a no-op success, not a
    // caught-and-ignored error, so any *real* failure is no longer
    // masked by "well, throwing was expected anyway".
    public UserProfileDTO createFromKeycloak(
            String keycloakId,
            String username,
            String email,
            String firstName,
            String lastName
    ) {

        return repository.findByKeycloakId(keycloakId)
                .map(mapper::toDto)
                .orElseGet(() -> {
                    UserProfile user = UserProfile.builder()
                            .keycloakId(keycloakId)
                            .username(username)
                            .email(email)
                            .firstName(firstName)
                            .lastName(lastName)
                            .build();

                    return mapper.toDto(repository.save(user));
                });
    }

    public UserProfileDTO getMyProfile(String keycloakId) {

        return mapper.toDto(
                repository.findByKeycloakId(keycloakId)
                        .orElseThrow(() -> new RuntimeException("User not found"))
        );
    }

    /**
     * Used only by the internal Feign endpoint other services call to
     * resolve a Keycloak subject into the canonical customerId (UserProfile.id).
     */
    public com.saidelhabhab.userservice.dto.CustomerRefDTO resolveCustomerRef(String keycloakId) {

        UserProfile user = repository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new RuntimeException(
                        "No user profile for this account yet — call POST /api/users/init after first login."));

        return new com.saidelhabhab.userservice.dto.CustomerRefDTO(user.getId(), user.getKeycloakId());
    }


    public UserProfileDTO updateProfile(String keycloakId, UserProfileDTO dto) {

        UserProfile user = repository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setUsername(dto.getUsername());
        user.setFirstName(dto.getFirstName());
        user.setLastName(dto.getLastName());
        user.setPhone(dto.getPhone());
        user.setAddress(dto.getAddress());

        UserProfile saved = repository.save(user);

        // 🔥 SYNC TO KEYCLOAK
        keycloakSyncService.syncUser(
                keycloakId,
                saved.getUsername(),
                saved.getEmail(),
                saved.getFirstName(),
                saved.getLastName()
        );

        return mapper.toDto(saved);
    }





}