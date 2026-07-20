package com.saidelhabhab.wishlistservice.config;

import feign.RequestInterceptor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Wishlist-service calls product-service's /api/products/{id}/stats/wishlist
 * endpoint via Feign to keep Product.wishlistCount in sync, and that endpoint
 * requires a valid JWT. Without this, those calls would 401 since Feign
 * doesn't forward the original caller's Authorization header by default.
 * Same pattern as order-service's FeignAuthConfig.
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
