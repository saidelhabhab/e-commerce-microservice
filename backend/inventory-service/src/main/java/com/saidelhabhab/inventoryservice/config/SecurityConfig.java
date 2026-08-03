package com.saidelhabhab.inventoryservice.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

    @Bean
    JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new KeycloakRoleConverter());
        return converter;
    }

    @Bean
    AccessDeniedHandler loggingAccessDeniedHandler() {
        return (request, response, ex) -> {
            var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            log.warn("Access denied on {} {} — principal: {}, authorities: {}",
                    request.getMethod(), request.getRequestURI(),
                    auth != null ? auth.getName() : "null",
                    auth != null ? auth.getAuthorities() : "none");
            response.setStatus(403);
        };
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationConverter jwtAuthenticationConverter,
                                             AccessDeniedHandler loggingAccessDeniedHandler) throws Exception {

        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex.accessDeniedHandler(loggingAccessDeniedHandler))
                .authorizeHttpRequests(auth -> auth
                        // Spring Boot internally forwards to /error to render any exception —
                        // without this, a plain 500 gets masked as a confusing 403 for anyone
                        // without ADMIN, since it'd otherwise fall into the hasRole("ADMIN") rule below.
                        .requestMatchers("/error").permitAll()
                        // reserve/confirm/release are triggered on behalf of whoever's order
                        // action caused them (a customer creating an order, or an admin
                        // confirming/cancelling one) — any authenticated caller is fine here.
                        .requestMatchers("/api/inventory/reserve", "/api/inventory/confirm", "/api/inventory/release",
                                "/api/inventory/reserve-batch", "/api/inventory/confirm-batch", "/api/inventory/release-batch")
                            .authenticated()
                        // Stock management and visibility is admin-only.
                        .anyRequest().hasRole("ADMIN"))
                .oauth2ResourceServer(oauth ->
                        oauth.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)));

        return http.build();
    }
}
