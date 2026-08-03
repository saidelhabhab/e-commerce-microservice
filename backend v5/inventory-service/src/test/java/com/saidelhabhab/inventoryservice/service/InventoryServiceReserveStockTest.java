package com.saidelhabhab.inventoryservice.service;

import com.saidelhabhab.inventoryservice.client.ProductClient;
import com.saidelhabhab.inventoryservice.dto.StockItemDTO;
import com.saidelhabhab.inventoryservice.entity.Inventory;
import com.saidelhabhab.inventoryservice.exception.InsufficientStockException;
import com.saidelhabhab.inventoryservice.mapper.InventoryMapper;
import com.saidelhabhab.inventoryservice.repository.InventoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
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

    @Mock
    private ProductClient productClient;

    @InjectMocks
    private InventoryService service;

    private final UUID productId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        // save() just returns whatever it was given, like a real JPA save would
        // for an entity that already has fields populated.
        lenient().when(repository.save(any(Inventory.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void reserveStock_whenNoInventoryRowExists_throwsInsufficientStockInsteadOfCreatingPhantomStock() {
        // Regression test: a row that has never had stock added to it has
        // 0 available, so requesting any positive quantity must be rejected
        // as insufficient stock — not silently allowed through.
        when(repository.findByProductIdAndVariantIdIsNull(productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.reserveStock(productId, null, 1))
                .isInstanceOf(InsufficientStockException.class);

        // The row itself is still created (so it exists for future admin
        // stock-adds), but nothing is reserved on it.
        verify(repository, atLeastOnce()).save(any(Inventory.class));
        verifyNoInteractions(productClient);
    }

    @Test
    void reserveStock_whenEnoughStockAvailable_reservesSuccessfullyAndSyncsProduct() {
        Inventory existing = Inventory.builder()
                .productId(productId)
                .variantId(null)
                .quantityAvailable(10)
                .quantityReserved(2)
                .build();

        when(repository.findByProductIdAndVariantIdIsNull(productId)).thenReturn(Optional.of(existing));

        service.reserveStock(productId, null, 3);

        assertThat(existing.getQuantityReserved()).isEqualTo(5);
        // quantityAvailable must NOT move on reserve — only quantityReserved does.
        assertThat(existing.getQuantityAvailable()).isEqualTo(10);
        verify(repository).save(existing);
        verify(productClient).syncQuantity(eq(productId), any());
    }

    @Test
    void reserveBatch_whenOneLineExceedsStock_reservesNothingAtAllAndReportsAllOffendingLines() {
        // This is the core regression test for the original bug: item A
        // (enough stock) must NOT be reserved just because item B (not
        // enough stock) fails later in the same order.
        UUID productA = UUID.randomUUID();
        UUID productB = UUID.randomUUID();

        Inventory invA = Inventory.builder().productId(productA).variantId(null)
                .quantityAvailable(50).quantityReserved(0).build();
        Inventory invB = Inventory.builder().productId(productB).variantId(null)
                .quantityAvailable(20).quantityReserved(0).build();

        when(repository.findByProductIdAndVariantIdIsNull(productA)).thenReturn(Optional.of(invA));
        when(repository.findByProductIdAndVariantIdIsNull(productB)).thenReturn(Optional.of(invB));

        List<StockItemDTO> items = List.of(
                new StockItemDTO(productA, null, 5, "Product A"),
                new StockItemDTO(productB, null, 25, "Product B") // exceeds available (20)
        );

        assertThatThrownBy(() -> service.reserveBatch(items))
                .isInstanceOf(InsufficientStockException.class)
                .satisfies(ex -> {
                    InsufficientStockException stockEx = (InsufficientStockException) ex;
                    assertThat(stockEx.getErrors()).hasSize(1);
                    assertThat(stockEx.getErrors().get(0).getAvailable()).isEqualTo(20);
                    assertThat(stockEx.getErrors().get(0).getRequested()).isEqualTo(25);
                });

        // Neither row was mutated — product A's stock must remain untouched
        // even though it individually had enough.
        assertThat(invA.getQuantityReserved()).isEqualTo(0);
        assertThat(invB.getQuantityReserved()).isEqualTo(0);
        verify(repository, never()).save(any(Inventory.class));
        verifyNoInteractions(productClient);
    }

    @Test
    void releaseStock_doesNotFabricateAvailableStock() {
        // Regression test for the exact bug reported: releasing a
        // reservation that was never actually granted (e.g. because the
        // reserve attempt failed) must NOT inflate quantityAvailable.
        Inventory existing = Inventory.builder()
                .productId(productId)
                .variantId(null)
                .quantityAvailable(20)
                .quantityReserved(0)
                .build();

        when(repository.findByProductIdAndVariantIdIsNull(productId)).thenReturn(Optional.of(existing));

        service.releaseStock(productId, null, 25);

        // quantityAvailable must be untouched by release — only
        // quantityReserved (floored at 0) moves.
        assertThat(existing.getQuantityAvailable()).isEqualTo(20);
        assertThat(existing.getQuantityReserved()).isEqualTo(0);
    }
}
