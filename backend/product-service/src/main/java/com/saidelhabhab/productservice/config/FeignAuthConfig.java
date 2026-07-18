package com.saidelhabhab.productservice.config;

import feign.RequestInterceptor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import jakarta.servlet.http.HttpServletRequest;

/**
 * product-service calls inventory-service (to seed a stock row when a
 * product/variant is created) via Feign, and inventory-service now requires
 * a valid JWT on every request. Without this, that call would 401 since
 * Feign doesn't forward the original caller's Authorization header by default.
 */
@Configuration
public class FeignAuthConfig {

    @Bean
    public RequestInterceptor bearerTokenForwardingInterceptor() {
        return requestTemplate -> {
            ServletRequestAttributes attrs =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();

            if (attrs == null) return;

            HttpServletRequest request = attrs.getRequest();
            String authorization = request.getHeader("Authorization");

            if (authorization != null) {
                requestTemplate.header("Authorization", authorization);
            }
        };
    }
}
