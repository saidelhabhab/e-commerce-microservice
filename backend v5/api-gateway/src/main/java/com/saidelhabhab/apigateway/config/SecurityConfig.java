package com.saidelhabhab.apigateway.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityWebFilterChain securityFilterChain(ServerHttpSecurity http) {

        return http
                .csrf(ServerHttpSecurity.CsrfSpec::disable)

                // ✅ مهم بزاف
                .cors(Customizer.withDefaults())

                .authorizeExchange(exchange -> exchange

                        // Public endpoints
                        .pathMatchers("/api/public/**").permitAll()

                        // Public products
                        .pathMatchers(HttpMethod.GET,
                                "/api/products/**",
                                "/api/categories/**",
                                "/api/search/**"
                        ).permitAll()

                        // Swagger
                        .pathMatchers("/swagger-ui/**", "/v3/api-docs/**").permitAll()

                        // Actuator
                        .pathMatchers("/actuator/**").permitAll()

                        // Everything else يحتاج JWT
                        .anyExchange().authenticated()
                )

                .oauth2ResourceServer(oauth ->
                        oauth.jwt(Customizer.withDefaults())
                )

                .build();
    }
}