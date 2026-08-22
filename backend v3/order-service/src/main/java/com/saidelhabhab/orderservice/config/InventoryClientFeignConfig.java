package com.saidelhabhab.orderservice.config;

import feign.codec.ErrorDecoder;
import org.springframework.context.annotation.Bean;

/**
 * Deliberately NOT annotated with @Configuration — per Spring Cloud
 * OpenFeign conventions, a class referenced via
 * @FeignClient(configuration = ...) must stay out of the main component
 * scan, otherwise its beans become the *default* for every Feign client in
 * the application instead of just this one.
 */
public class InventoryClientFeignConfig {

    @Bean
    public ErrorDecoder errorDecoder() {
        return new InventoryFeignErrorDecoder();
    }
}
