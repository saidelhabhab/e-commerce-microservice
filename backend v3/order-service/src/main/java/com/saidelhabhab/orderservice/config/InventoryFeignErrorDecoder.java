package com.saidelhabhab.orderservice.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.saidelhabhab.orderservice.dto.ApiErrorResponse;
import com.saidelhabhab.orderservice.exception.InsufficientStockException;
import com.saidelhabhab.orderservice.exception.InventoryNotFoundException;
import feign.Response;
import feign.codec.ErrorDecoder;
import lombok.extern.slf4j.Slf4j;

import java.io.IOException;
import java.io.InputStream;

/**
 * Without this, every non-2xx response from inventory-service surfaces to
 * OrderService as a generic FeignException whose message is just
 * "[400] during [POST] ...", which is what used to reach the Angular
 * interceptor as an unreadable "Something went wrong (HTTP 400)".
 * This decoder reads inventory-service's structured body back into the
 * same InsufficientStockException shape order-service's own
 * GlobalExceptionHandler already knows how to render, so the *original*
 * per-product "Only 20 items are available for Samsung Galaxy S25."
 * message reaches the browser unchanged.
 */
@Slf4j
public class InventoryFeignErrorDecoder implements ErrorDecoder {

    private final ObjectMapper mapper = new ObjectMapper();
    private final ErrorDecoder fallback = new Default();

    @Override
    public Exception decode(String methodKey, Response response) {

        if (response.status() == 400 && response.body() != null) {
            try (InputStream body = response.body().asInputStream()) {
                ApiErrorResponse parsed = mapper.readValue(body, ApiErrorResponse.class);
                if (parsed.getErrors() != null && !parsed.getErrors().isEmpty()) {
                    return new InsufficientStockException(parsed.getErrors());
                }
            } catch (IOException e) {
                log.warn("Could not parse inventory-service error body for {}, falling back to generic decoding.",
                        methodKey, e);
            }
        }

        if (response.status() == 404) {
            return new InventoryNotFoundException(
                    "Inventory record not found for this request (" + methodKey + ")");
        }

        return fallback.decode(methodKey, response);
    }
}
