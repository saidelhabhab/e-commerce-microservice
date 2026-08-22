package com.saidelhabhab.inventoryservice.exception;

import com.saidelhabhab.inventoryservice.dto.StockErrorDTO;
import lombok.Getter;

import java.util.List;

/**
 * Thrown when one or more requested quantities exceed what is currently
 * sellable (quantityAvailable - quantityReserved). Carries the full list of
 * offending lines so the caller can render a precise, per-product message
 * instead of a generic 400.
 *
 * IMPORTANT: this exception must only ever be thrown BEFORE any inventory
 * row has been mutated for the batch being validated — see
 * InventoryService#reserveBatch, which runs a read-only check pass first and
 * only writes once it is certain every line can be satisfied.
 */
@Getter
public class InsufficientStockException extends RuntimeException {

    private final List<StockErrorDTO> errors;

    public InsufficientStockException(List<StockErrorDTO> errors) {
        super("Insufficient stock");
        this.errors = errors;
    }
}
