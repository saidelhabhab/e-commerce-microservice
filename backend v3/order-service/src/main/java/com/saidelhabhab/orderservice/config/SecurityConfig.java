package com.saidelhabhab.orderservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new KeycloakRoleConverter());
        return converter;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationConverter jwtAuthenticationConverter) throws Exception {

        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/error").permitAll()
                        // Admin-only paged listing must be matched before the generic
                        // single-segment "/api/orders/*" rule below, since "/page" would
                        // otherwise satisfy that wildcard too.
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/orders/page").hasRole("ADMIN")
                        // Customer actions: place an order, view your own orders/order.
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/orders").authenticated()
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/orders/me").authenticated()
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/orders/*").authenticated()
                        // Called by product-service (via Feign, forwarding the caller's
                        // JWT) to gate "verified purchase" reviews. Two path segments
                        // after /api/orders/, so it wouldn't match the single-segment
                        // wildcard rule above — needs its own explicit rule or it falls
                        // through to the ADMIN-only catch-all below.
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/orders/verify-purchase/*").authenticated()
                        // Everything else (list all orders, status transitions) is admin-only.
                        .anyRequest().hasRole("ADMIN"))
                .oauth2ResourceServer(oauth ->
                        oauth.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)));

        return http.build();
    }
}
