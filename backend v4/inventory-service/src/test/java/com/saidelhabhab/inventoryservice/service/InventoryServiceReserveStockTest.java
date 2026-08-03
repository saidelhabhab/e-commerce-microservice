package com.saidelhabhab.inventoryservice.service;

import com.saidelhabhab.inventoryservice.entity.Inventory;
import com.saidelhabhab.inventoryservice.mapper.InventoryMapper;
import com.saidelhabhab.inventoryservice.repository.InventoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryServiceReserveStockTest {

    @Mock
    private InventoryRepository repository;

    @Mock
    private InventoryMapper mapper;

    @InjectMocks
    private InventoryService service;

    private final UUID productId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        // save() just returns whatever it was given, like a real JPA save would
        // for an entity that already has fields populated.
        when(repository.save(any(Inventory.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void reserveStock_whenNoInventoryRowExists_createsOneInsteadOfThrowing() {
        // Regression test: reserveStock used to call a strict find() that threw
        // "Inventory not found" (surfacing as a masked 403 through /error handling)
        // whenever a product had never had a stock row created for it.
        when(repository.findByProductIdAndVariantIdIsNull(productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.reserveStock(productId, null, 1))
                .isInstanceOf(RuntimeException.class)
                .hasMessage("Not enough stock"); // correct business error, not a crash

        verify(repository, atLeastOnce()).save(any(Inventory.class));
    }

    @Test
    void reserveStock_whenEnoughStockAvailable_reservesSuccessfully() {
        Inventory existing = Inventory.builder()
                .productId(productId)
                .variantId(null)
                .quantityAvailable(10)
                .quantityReserved(2)
                .build();

        when(repository.findByProductIdAndVariantIdIsNull(productId)).thenReturn(Optional.of(existing));

        service.reserveStock(productId, null, 3);

        assertThat(existing.getQuantityReserved()).isEqualTo(5);
        verify(repository).save(existing);
    }

    @Test
    void releaseStock_whenNoInventoryRowExists_selfHealsInsteadOfThrowing() {
        when(repository.findByProductIdAndVariantIdIsNull(productId)).thenReturn(Optional.empty());

        // Should not throw — releasing stock for a row that doesn't exist yet
        // just creates it with the released quantity applied.
        service.releaseStock(productId, null, 2);

        verify(repository, atLeastOnce()).save(any(Inventory.class));
    }
}
