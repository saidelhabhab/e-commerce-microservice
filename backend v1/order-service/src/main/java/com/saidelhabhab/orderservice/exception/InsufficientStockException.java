package com.saidelhabhab.orderservice.exception;

import com.saidelhabhab.orderservice.dto.StockErrorDTO;
import lombok.Getter;

import java.util.List;

@Getter
public class InsufficientStockException extends RuntimeException {

    private final List<StockErrorDTO> errors;

    public InsufficientStockException(List<StockErrorDTO> errors) {
        super("Insufficient stock");
        this.errors = errors;
    }
}
