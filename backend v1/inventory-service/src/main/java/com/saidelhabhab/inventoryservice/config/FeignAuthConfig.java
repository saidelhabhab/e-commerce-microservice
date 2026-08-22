package com.saidelhabhab.inventoryservice.config;

import feign.RequestInterceptor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import jakarta.servlet.http.HttpServletRequest;

/**
 * inventory-service calls product-service's /api/products/{id}/inventory-sync
 * endpoint via Feign to keep Product/Variant.quantity in sync, and that
 * endpoint requires a valid JWT. Same pattern as order-service's and
 * cart-service's FeignAuthConfig — forwards whatever Authorization header
 * this instance itself received (whether from the API gateway directly, or
 * forwarded again by order-service).
 */
@Configuration
public class FeignAuthConfig {

    private static final Logger log = LoggerFactory.getLogger(FeignAuthConfig.class);

    @Bean
    public RequestInterceptor bearerTokenForwardingInterceptor() {
        return requestTemplate -> {
            ServletRequestAttributes attrs =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();

            if (attrs == null) {
                log.warn("Feign call to {} has no RequestContext bound to this thread — " +
                                "no Authorization header will be forwarded, downstream call will be anonymous.",
                        requestTemplate.url());
                return;
            }

            HttpServletRequest request = attrs.getRequest();
            String authorization = request.getHeader("Authorization");

            if (authorization == null) {
                log.warn("Feign call to {} — incoming request had no Authorization header to forward.",
                        requestTemplate.url());
                return;
            }

            requestTemplate.header("Authorization", authorization);
        };
    }
}
