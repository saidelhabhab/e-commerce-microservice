package com.saidelhabhab.inventoryservice.service;

import com.saidelhabhab.inventoryservice.client.ProductClient;
import com.saidelhabhab.inventoryservice.dto.*;
import com.saidelhabhab.inventoryservice.entity.Inventory;
import com.saidelhabhab.inventoryservice.exception.InsufficientStockException;
import com.saidelhabhab.inventoryservice.exception.ProductSyncException;
import com.saidelhabhab.inventoryservice.mapper.InventoryMapper;
import com.saidelhabhab.inventoryservice.repository.InventoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Single owner of the stock workflow (reserve / confirm / release / admin
 * stock changes). Two invariants matter more than anything else here:
 *
 * 1. An order is either FULLY reservable or NOT RESERVED AT ALL. A batch of
 *    N cart lines is checked in one read-only pass first; nothing is
 *    written unless every single line can be satisfied. This is what makes
 *    {@link #reserveBatch} safe to call once per order instead of once per
 *    item — the old per-item loop in order-service used to reserve items
 *    1..k-1 and only then discover item k didn't have enough stock, at
 *    which point it tried to "roll back" by calling releaseStock for every
 *    line in the request (including ones that were never reserved), which
 *    is exactly what caused inventory to inflate (20 + 25 = 45).
 *
 * 2. quantityAvailable is only ever touched by confirmStock (the point at
 *    which stock physically leaves — payment confirmed) and by explicit
 *    admin stock additions. reserveStock/releaseStock only move
 *    quantityReserved back and forth. Symmetric by construction: whatever
 *    reserveStock adds to quantityReserved, releaseStock subtracts from
 *    quantityReserved — and nothing else. The previous releaseStock
 *    implementation additionally added qty back onto quantityAvailable,
 *    which had never been subtracted from it in the first place, silently
 *    fabricating stock every time a reservation was released (including
 *    when it was released because it had never actually succeeded).
 *
 * 3. Lines are aggregated by (productId, variantId) before locking, so a
 *    batch that (unusually) contains two lines for the same SKU is
 *    resolved against a single locked row with the summed quantity —
 *    never against two separately-fetched in-memory copies of the same
 *    row, which would let the second save silently overwrite the first.
 */
@Service
@RequiredArgsConstructor
@Slf4j
@CacheConfig(cacheNames = "inventory")
public class InventoryService {

    private final InventoryRepository repository;
    private final InventoryMapper mapper;
    private final ProductClient productClient;

    // =====================================================================
    // RESERVE
    // =====================================================================

    /**
     * Atomically validates and reserves every line of an order.
     * All-or-nothing: if any line requests more than is currently sellable
     * (quantityAvailable - quantityReserved), NOTHING is reserved and an
     * {@link InsufficientStockException} carrying every offending line is
     * thrown.
     */
    @Transactional
    @CacheEvict(allEntries = true)
    public List<InventoryResponseDTO> reserveBatch(List<StockItemDTO> items) {

        List<AggregatedLine> lines = aggregateAndLock(items);

        // ---- Pass 1: validate only. No mutation happens here. ----
        List<StockErrorDTO> errors = new ArrayList<>();
        for (AggregatedLine line : lines) {
            int available = line.inventory.getQuantityAvailable() - line.inventory.getQuantityReserved();
            if (line.quantity > available) {
                errors.add(StockErrorDTO.builder()
                        .productId(line.productId)
                        .productName(line.productName)
                        .variantId(line.variantId)
                        .requested(line.quantity)
                        .available(Math.max(available, 0))
                        .message(buildInsufficientMessage(line.productName, Math.max(available, 0)))
                        .build());
            }
        }

        if (!errors.isEmpty()) {
            // Nothing was written — safe to just throw. The @Transactional
            // boundary would roll back writes anyway, but there simply are
            // none to roll back, which is the point.
            throw new InsufficientStockException(errors);
        }

        // ---- Pass 2: every line fits, now actually reserve. ----
        List<InventoryResponseDTO> results = new ArrayList<>();
        for (AggregatedLine line : lines) {
            line.inventory.setQuantityReserved(line.inventory.getQuantityReserved() + line.quantity);
            Inventory saved = repository.save(line.inventory);
            syncProduct(saved);
            results.add(mapper.toDto(saved));
        }

        return results;
    }

    @Transactional
    @CacheEvict(allEntries = true)
    public void reserveStock(UUID productId, Long variantId, Integer qty) {
        reserveBatch(List.of(new StockItemDTO(productId, variantId, qty, null)));
    }

    // =====================================================================
    // CONFIRM (payment succeeded — stock physically leaves the warehouse)
    // =====================================================================

    @Transactional
    @CacheEvict(allEntries = true)
    public List<InventoryResponseDTO> confirmBatch(List<StockItemDTO> items) {

        List<AggregatedLine> lines = aggregateAndLock(items);
        List<InventoryResponseDTO> results = new ArrayList<>();

        for (AggregatedLine line : lines) {
            Inventory inv = line.inventory;

            int newAvailable = inv.getQuantityAvailable() - line.quantity;
            int newReserved = inv.getQuantityReserved() - line.quantity;

            if (newAvailable < 0) {
                throw new IllegalStateException(
                        "Stock inconsistent for product " + line.productId
                                + ": confirming " + line.quantity
                                + " would drive quantityAvailable negative");
            }

            inv.setQuantityAvailable(newAvailable);
            inv.setQuantityReserved(Math.max(0, newReserved));

            Inventory saved = repository.save(inv);
            syncProduct(saved);
            results.add(mapper.toDto(saved));
        }

        return results;
    }

    @Transactional
    @CacheEvict(allEntries = true)
    public void confirmStock(UUID productId, Long variantId, Integer qty) {
        confirmBatch(List.of(new StockItemDTO(productId, variantId, qty, null)));
    }

    // =====================================================================
    // RELEASE (order cancelled, or a reservation attempt is being undone)
    // =====================================================================

    @Transactional
    @CacheEvict(allEntries = true)
    public List<InventoryResponseDTO> releaseBatch(List<StockItemDTO> items) {

        List<AggregatedLine> lines = aggregateAndLock(items);
        List<InventoryResponseDTO> results = new ArrayList<>();

        for (AggregatedLine line : lines) {
            Inventory inv = line.inventory;

            // Mirror image of reserveStock: only ever undo what reserving
            // could have done (increment quantityReserved). Never touch
            // quantityAvailable here — it was never decremented at reserve
            // time, so adding to it on release fabricates stock.
            int newReserved = inv.getQuantityReserved() - line.quantity;
            inv.setQuantityReserved(Math.max(0, newReserved));

            Inventory saved = repository.save(inv);
            syncProduct(saved);
            results.add(mapper.toDto(saved));
        }

        return results;
    }

    @Transactional
    @CacheEvict(allEntries = true)
    public void releaseStock(UUID productId, Long variantId, Integer qty) {
        releaseBatch(List.of(new StockItemDTO(productId, variantId, qty, null)));
    }

    // =====================================================================
    // ADMIN
    // =====================================================================

    @Transactional
    @CacheEvict(allEntries = true)
    public InventoryResponseDTO createInventory(UUID productId, Long variantId) {

        boolean exists = variantId == null
                ? repository.findByProductIdAndVariantIdIsNull(productId).isPresent()
                : repository.findByProductIdAndVariantId(productId, variantId).isPresent();

        if (exists) {
            return getInventory(productId, variantId);
        }

        Inventory inventory = Inventory.builder()
                .productId(productId)
                .variantId(variantId)
                .quantityAvailable(0)
                .quantityReserved(0)
                .build();

        return mapper.toDto(repository.save(inventory));
    }

    /**
     * Called ONLY by product-service, while seeding the inventory row for a
     * brand-new product/variant it just created. Deliberately does NOT call
     * syncProduct() — product-service already set Product.quantity /
     * Variant.quantity from the same request DTO a moment earlier, in the
     * very transaction that is still open when this call arrives, so:
     *  (a) syncing back would tell product-service something it already
     *      knows, and
     *  (b) product-service's own /inventory-sync endpoint would try to read
     *      a product row that hasn't committed yet from this request's
     *      point of view, fail with "not found", and unwind back here as a
     *      ProductSyncException — rolling back the stock we were only
     *      trying to seed in the first place. (This is exactly what used
     *      to happen: every new product silently ended up with 0 real
     *      stock in inventory-service, logged as a 503 in product-service
     *      and swallowed.)
     * Use addStock() below for any restock that originates independently
     * of product-service (e.g. an admin acting directly on inventory-service).
     */
    @Transactional
    @CacheEvict(allEntries = true)
    public InventoryResponseDTO seedStock(InventoryRequestDTO dto) {

        Inventory inv = findOrCreate(dto.getProductId(), dto.getVariantId());
        inv.setQuantityAvailable(inv.getQuantityAvailable() + dto.getQuantity());

        Inventory saved = repository.save(inv);
        return mapper.toDto(saved);
    }

    @Transactional
    @CacheEvict(allEntries = true)
    public InventoryResponseDTO addStock(InventoryRequestDTO dto) {

        Inventory inv = findOrCreate(dto.getProductId(), dto.getVariantId());
        inv.setQuantityAvailable(inv.getQuantityAvailable() + dto.getQuantity());

        Inventory saved = repository.save(inv);
        syncProduct(saved);
        return mapper.toDto(saved);
    }

    // =====================================================================
    // READ
    // =====================================================================

    public InventoryResponseDTO getInventory(UUID productId, Long variantId) {
        return mapper.toDto(findOrCreate(productId, variantId));
    }

    @Cacheable(key = "'all'")
    @Transactional(readOnly = true)
    public List<InventoryResponseDTO> getAll() {
        return repository.findAll()
                .stream()
                .map(mapper::toDto)
                .filter(i -> i.getProductId() != null)
                .toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(key = "#productId")
    public List<InventoryResponseDTO> getByProductId(UUID productId) {
        return repository.findAll()
                .stream()
                .filter(i -> i.getProductId().equals(productId))
                .map(mapper::toDto)
                .toList();
    }

    // =====================================================================
    // HELPERS
    // =====================================================================

    private static final class AggregatedLine {
        UUID productId;
        Long variantId;
        String productName;
        int quantity;
        Inventory inventory;
    }

    /**
     * Merges duplicate (productId, variantId) lines by summing their
     * quantities, then locks each distinct row exactly once — in a stable
     * order (productId, then variantId nulls-first) so two concurrent
     * multi-item orders that share products lock rows in the same order
     * and never deadlock each other.
     */
    private List<AggregatedLine> aggregateAndLock(List<StockItemDTO> items) {

        LinkedHashMap<String, AggregatedLine> byKey = new LinkedHashMap<>();
        for (StockItemDTO item : items) {
            String key = item.getProductId() + "|" + item.getVariantId();
            AggregatedLine line = byKey.get(key);
            if (line == null) {
                line = new AggregatedLine();
                line.productId = item.getProductId();
                line.variantId = item.getVariantId();
                line.productName = item.getProductName();
                line.quantity = 0;
                byKey.put(key, line);
            }
            line.quantity += item.getQuantity();
            if (line.productName == null && item.getProductName() != null) {
                line.productName = item.getProductName();
            }
        }

        List<AggregatedLine> lines = new ArrayList<>(byKey.values());
        lines.sort(Comparator
                .comparing((AggregatedLine l) -> l.productId)
                .thenComparing(l -> l.variantId == null ? Long.MIN_VALUE : l.variantId));

        for (AggregatedLine line : lines) {
            line.inventory = findOrCreate(line.productId, line.variantId);
        }

        return lines;
    }

    private Inventory findOrCreate(UUID productId, Long variantId) {
        try {
            return variantId == null
                    ? repository.findByProductIdAndVariantIdIsNull(productId)
                        .orElseGet(() -> createEmptyRow(productId, null))
                    : repository.findByProductIdAndVariantId(productId, variantId)
                        .orElseGet(() -> createEmptyRow(productId, variantId));
        } catch (DataIntegrityViolationException race) {
            // Two concurrent first-time requests for the same product both
            // missed the row and both tried to insert it — the unique
            // constraint on (product_id, variant_id) caught the loser.
            // Re-read; the winner's row is now there.
            log.debug("Concurrent inventory row creation detected for product {} / variant {}, re-reading.",
                    productId, variantId);
            return variantId == null
                    ? repository.findByProductIdAndVariantIdIsNull(productId)
                        .orElseThrow(() -> race)
                    : repository.findByProductIdAndVariantId(productId, variantId)
                        .orElseThrow(() -> race);
        }
    }

    private Inventory createEmptyRow(UUID productId, Long variantId) {
        Inventory inv = Inventory.builder()
                .productId(productId)
                .variantId(variantId)
                .quantityAvailable(0)
                .quantityReserved(0)
                .build();
        return repository.save(inv);
    }

    private String buildInsufficientMessage(String productName, int available) {
        String suffix = (productName != null && !productName.isBlank()) ? " for " + productName : "";
        return "Only " + available + " item" + (available == 1 ? "" : "s") + " are available" + suffix + ".";
    }

    /**
     * Pushes the freshly-persisted sellable quantity to product-service so
     * Product/Variant.quantity never drifts from inventory-service. Any
     * failure here (network error, product-service down, etc.) is
     * propagated so the enclosing @Transactional method rolls back the
     * local inventory change too — the two services move together or not
     * at all, which is the closest a cross-service call can get to the
     * single-transaction guarantee a monolith would give for free.
     */
    private void syncProduct(Inventory inv) {
        int sellable = Math.max(0, inv.getQuantityAvailable() - inv.getQuantityReserved());
        try {
            productClient.syncQuantity(
                    inv.getProductId(),
                    new ProductClient.ProductQuantitySyncRequest(inv.getVariantId(), sellable));
        } catch (Exception e) {
            throw new ProductSyncException(
                    "Failed to synchronize product " + inv.getProductId()
                            + " (variant " + inv.getVariantId() + ") with inventory change", e);
        }
    }
}
