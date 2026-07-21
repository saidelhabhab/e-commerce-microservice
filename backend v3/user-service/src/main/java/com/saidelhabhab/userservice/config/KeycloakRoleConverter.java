package com.saidelhabhab.userservice.config;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.*;
import java.util.stream.Collectors;

public class KeycloakRoleConverter implements Converter<Jwt, Collection<GrantedAuthority>> {

    @Override
    public Collection<GrantedAuthority> convert(Jwt jwt) {

        Collection<GrantedAuthority> authorities = new ArrayList<>();

        Map<String, Object> realmAccess =
                jwt.getClaim("realm_access");

        if (realmAccess != null) {

            Collection<String> roles =
                    (Collection<String>) realmAccess.get("roles");

            authorities.addAll(
                    roles.stream()
                            .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                            .collect(Collectors.toList())
            );
        }

        Map<String, Object> resourceAccess =
                jwt.getClaim("resource_access");

        if (resourceAccess != null) {

            Map<String, Object> client =
                    (Map<String, Object>) resourceAccess.get("ecommerce-client");

            if (client != null) {

                Collection<String> roles =
                        (Collection<String>) client.get("roles");

                authorities.addAll(
                        roles.stream()
                                .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                                .collect(Collectors.toList())
                );
            }
        }

        return authorities;
    }
}