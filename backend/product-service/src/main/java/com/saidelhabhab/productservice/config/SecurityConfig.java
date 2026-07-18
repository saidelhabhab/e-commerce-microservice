package com.saidelhabhab.productservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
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
                        // Product images must load in a plain <img src="...">
                        // with no Authorization header attached.
                        .requestMatchers(HttpMethod.GET, "/uploads/**").permitAll()
                        // Anyone can browse the catalogue without signing in.
                        .requestMatchers(HttpMethod.GET, "/api/products/**").permitAll()
                        // Viewing a product / adding to cart / wishlisting / buying are
                        // triggered by ordinary shoppers, not just admins — any signed-in
                        // caller (including service-to-service calls forwarding the
                        // shopper's token) may report these stats.
                        .requestMatchers(HttpMethod.POST, "/api/products/*/view").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/products/*/stats/**").authenticated()
                        // Creating/editing/deleting products (including images,
                        // status and visibility) is an admin action.
                        .anyRequest().hasRole("ADMIN"))
                .oauth2ResourceServer(oauth ->
                        oauth.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)));

        return http.build();
    }
}
