package com.saidelhabhab.orderservice.config;

import feign.RequestInterceptor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import jakarta.servlet.http.HttpServletRequest;

/**
 * order-service calls inventory-service (reserve/confirm/release stock) via
 * Feign, and inventory-service now requires a valid JWT on every request.
 * Without this, those calls would 401/403 since Feign doesn't forward the
 * original caller's Authorization header by default.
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
