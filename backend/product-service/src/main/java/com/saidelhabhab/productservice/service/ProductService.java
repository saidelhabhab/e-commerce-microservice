package com.saidelhabhab.productservice.service;

import com.saidelhabhab.productservice.client.InventoryClient;
import com.saidelhabhab.productservice.dto.InventoryRequestDTO;
import com.saidelhabhab.productservice.dto.ProductRequestDTO;
import com.saidelhabhab.productservice.dto.ProductResponseDTO;
import com.saidelhabhab.productservice.dto.ProductVariantDTO;
import com.saidelhabhab.productservice.entity.Product;
import com.saidelhabhab.productservice.entity.ProductVariant;
import com.saidelhabhab.productservice.enums.ProductStatus;
import com.saidelhabhab.productservice.enums.ProductVisibility;
import com.saidelhabhab.productservice.exception.ProductNotFoundException;
import com.saidelhabhab.productservice.mapper.ProductMapper;
import com.saidelhabhab.productservice.repository.ProductRepository;
import com.saidelhabhab.productservice.util.ProductDescriptionSanitizer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang.StringUtils;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;
import java.util.UUID;

@Transactional
@Service
@RequiredArgsConstructor
@Slf4j
public class ProductService {

    private final ProductRepository repository;
    private final ProductMapper mapper;
    private final InventoryClient inventoryClient;
    private final ProductImageService imageService;
    private final ReviewService reviewService;
    private final ProductDescriptionSanitizer descriptionSanitizer;


    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public ProductResponseDTO create(ProductRequestDTO dto) {

        if (dto.getBarcode() != null &&
                repository.existsByBarcode(dto.getBarcode())) {

            throw new RuntimeException("Barcode already exists");
        }

        // Sanitize first — mapper.toEntity() below copies this value
        // straight onto the entity, and the meta-description derivation
        // further down reads it too, so both must only ever see HTML
        // that's already been through the allowlist.
        dto.setDescription(descriptionSanitizer.sanitize(dto.getDescription()));

        Product product = mapper.toEntity(dto);

        product.setProductId(UUID.randomUUID());

        // Barcode
        if (StringUtils.isBlank(dto.getBarcode())) {

            String barcode;

            do {
                barcode = generateBarcode();
            } while (repository.existsByBarcode(barcode));

            product.setBarcode(barcode);

        } else {

            if (repository.existsByBarcode(dto.getBarcode())) {
                throw new RuntimeException("Barcode already exists");
            }

            product.setBarcode(dto.getBarcode());
        }

        // Slug
        product.setSlug(generateSlug(dto.getName()));

        // Meta Title
                if (StringUtils.isBlank(dto.getMetaTitle())) {
                    product.setMetaTitle(dto.getName());
                } else {
                    product.setMetaTitle(dto.getMetaTitle());
                }

        // Meta Description
                if (StringUtils.isBlank(dto.getMetaDescription())) {
                    // Description is now rich HTML, not plain text — a naive
                    // substring() here would previously have produced a
                    // <meta name="description"> full of (possibly truncated,
                    // unclosed) markup. Strip tags down to plain text first.
                    String plainText = descriptionSanitizer.toPlainText(dto.getDescription());
                    if (StringUtils.isNotBlank(plainText)) {
                        product.setMetaDescription(
                                plainText.length() > 160
                                        ? plainText.substring(0, 160)
                                        : plainText
                        );
                    }
                } else {
                    product.setMetaDescription(dto.getMetaDescription());
                }

        if (dto.getStatus() != null) {
            product.setStatus(dto.getStatus());
        }
        if (dto.getVisibility() != null) {
            product.setVisibility(dto.getVisibility());
        }

        if (dto.getVariants() != null &&
                !dto.getVariants().isEmpty()) {

            product.setHasVariants(true);

            List<ProductVariant> variants =
                    mapper.toVariantEntityList(dto.getVariants());

            variants.forEach(v -> {

                v.setSku(
                        "SKU-" +
                                UUID.randomUUID()
                                        .toString()
                                        .substring(0, 8)
                );

                v.setProduct(product);
            });

            product.setVariants(variants);

        } else {

            product.setHasVariants(false);
        }

        Product saved = repository.save(product);

        // ==========================
        // IMAGES — created in this same request/transaction, no second
        // call needed. Delegates to ProductImageService so primary-image
        // detection and mainImage sync logic lives in exactly one place.
        // ==========================

        if (dto.getImages() != null && !dto.getImages().isEmpty()) {
            dto.getImages().forEach(imgDto -> imageService.add(saved.getProductId(), imgDto));
        }

        // ==========================
        // SEED INVENTORY — best-effort. This used to be a hard dependency:
        // any hiccup calling inventory-service (including it being briefly
        // unreachable) threw a RuntimeException that the generic handler
        // turned into a 400 for the client, even though the product row
        // (and its images) had already been committed successfully. A
        // stock-sync problem should never be reported as "product creation
        // failed" — the product exists either way; inventory can be
        // reconciled afterward (InventoryService.findOrCreate lazily opens
        // a row on first reserve/confirm/get if this never ran).
        // ==========================

        if (!saved.isHasVariants()) {

            seedInventory(saved.getProductId(), null, dto.getQuantity());

        } else {

            saved.getVariants().forEach(v ->
                    seedInventory(saved.getProductId(), v.getId(), v.getQuantity())
            );
        }

        return mapper.toDto(saved);
    }

    /**
     * Opens the inventory row for a product/variant and seeds it with the
     * quantity set at creation time. Without the addStock call, every new
     * product starts with 0 real stock in inventory-service regardless of
     * what quantity was entered in the form — reserveStock() then rejects
     * every order for it with "Not enough stock".
     */
    private void seedInventory(UUID productId, Long variantId, Integer quantity) {
        try {
            inventoryClient.createInventory(productId, variantId);

            if (quantity != null && quantity > 0) {
                InventoryRequestDTO stock = new InventoryRequestDTO();
                stock.setProductId(productId);
                stock.setVariantId(variantId);
                stock.setQuantity(quantity);
                inventoryClient.seedStock(stock);
            }
        } catch (Exception e) {
            log.warn("Failed to sync inventory for product {} (variant {}) — product was still created. " +
                            "Stock will need to be added manually or reconciled once inventory-service is reachable.",
                    productId, variantId, e);
        }
    }

    private String generateBarcode() {

        String barcode;

        do {
            barcode = String.format("%013d",
                    ThreadLocalRandom.current().nextLong(1000000000000L, 9999999999999L));
        } while (repository.existsByBarcode(barcode));

        return barcode;
    }

    // GET ALL
    @Transactional(readOnly = true)
    @Cacheable(value = "products")
    public List<ProductResponseDTO> getAll() {
        return mapper.toDtoList(repository.findAll());
    }

    // GET BY ID
    @Cacheable(value = "product", key = "#productId")
    @Transactional(readOnly = true)
    public ProductResponseDTO getById(UUID productId) {
        Product product = findOrThrow(productId);
        ProductResponseDTO dto = mapper.toDto(product);
        dto.setRatingDistribution(reviewService.getRatingDistribution(productId));
        return dto;
    }

    // UPDATE
    @Transactional
    @Caching(evict = {
            @CacheEvict(value = "product", key = "#productId"),
            @CacheEvict(value = "products", allEntries = true),
    })
    public ProductResponseDTO update(UUID productId, ProductRequestDTO dto) {

        Product product = findOrThrow(productId);

        // =========================
        // SAVE OLD VALUES (IMPORTANT)
        // =========================
        String oldName = product.getName();
        String oldBarcode = product.getBarcode();


        // =========================
        // BARCODE HANDLING
        // =========================
        if (StringUtils.isBlank(dto.getBarcode())) {

            // Frontend left barcode empty → keep the current one
            dto.setBarcode(oldBarcode);

        } else {

            // User entered a new barcode
            if (!Objects.equals(oldBarcode, dto.getBarcode())
                    && repository.existsByBarcode(dto.getBarcode())) {

                throw new RuntimeException("Barcode already exists");
            }
        }

        // =========================
        // MAP BASIC FIELDS
        // =========================
        dto.setDescription(descriptionSanitizer.sanitize(dto.getDescription()));
        mapper.update(dto, product);

        if (dto.getStatus() != null) {
            product.setStatus(dto.getStatus());
        }
        if (dto.getVisibility() != null) {
            product.setVisibility(dto.getVisibility());
        }

        // =========================
        // SLUG UPDATE IF NAME CHANGED
        // =========================
        if (!Objects.equals(oldName, dto.getName())) {
            product.setSlug(generateSlug(dto.getName()));
        }

        // =========================
        // VARIANTS HANDLING — diff-based sync.
        //
        // Never replace the whole collection: inventory-service and
        // order-service both key off variant id (and cart-service off id
        // too), so recreating variants with fresh auto-generated ids on
        // every update silently orphans existing stock rows and past
        // order lines. Instead: update variants whose id is present and
        // matches an existing one, append variants with no id as new,
        // and remove existing variants whose id is absent from the
        // incoming list.
        // =========================
        if (dto.getVariants() != null && !dto.getVariants().isEmpty()) {

            product.setHasVariants(true);
            product.setPrice(null);
            List<ProductVariant> newlyAdded = syncVariants(product, dto.getVariants());

            imageService.syncImages(productId, dto.getImages());

            Product saved = repository.save(product);

            // New variants need their own inventory row, same as at
            // creation time — their ids are only populated after the save
            // above (IDENTITY generation). Best-effort, same reasoning as
            // seedInventory() in create(): a downstream inventory hiccup
            // must not fail a product edit that already succeeded.
            newlyAdded.forEach(v -> seedInventory(saved.getProductId(), v.getId(), v.getQuantity()));

            return mapper.toDto(saved);
        }

        product.setHasVariants(false);
        product.getVariants().clear();
        imageService.syncImages(productId, dto.getImages());

        Product saved = repository.save(product);

        return mapper.toDto(saved);
    }

    /**
     * Diff-based variant sync: updates variants whose id matches an
     * existing one in place (preserving id/SKU so inventory-service and
     * order-service references stay valid), appends variants with no id
     * as new, and removes existing variants whose id is absent from
     * {@code requested}. Returns the newly-created variants so the caller
     * can create their inventory rows once ids are assigned on save.
     */
    private List<ProductVariant> syncVariants(Product product, List<ProductVariantDTO> requested) {

        List<ProductVariant> current = product.getVariants();
        if (current == null) {
            current = new java.util.ArrayList<>();
            product.setVariants(current);
        }

        java.util.Map<Long, ProductVariant> byId = current.stream()
                .filter(v -> v.getId() != null)
                .collect(Collectors.toMap(ProductVariant::getId, v -> v));

        java.util.Set<Long> keepIds = requested.stream()
                .map(ProductVariantDTO::getId)
                .filter(Objects::nonNull)
                .collect(java.util.stream.Collectors.toSet());

        current.removeIf(v -> v.getId() != null && !keepIds.contains(v.getId()));

        List<ProductVariant> newlyAdded = new java.util.ArrayList<>();

        for (ProductVariantDTO reqVariant : requested) {
            ProductVariant existing = reqVariant.getId() != null ? byId.get(reqVariant.getId()) : null;

            if (existing != null) {
                existing.setColor(reqVariant.getColor());
                existing.setRam(reqVariant.getRam());
                existing.setStorage(reqVariant.getStorage());
                existing.setPrice(reqVariant.getPrice());
                existing.setQuantity(reqVariant.getQuantity());
                // id, sku, product link intentionally left untouched
            } else {
                ProductVariant created = new ProductVariant();
                created.setColor(reqVariant.getColor());
                created.setRam(reqVariant.getRam());
                created.setStorage(reqVariant.getStorage());
                created.setPrice(reqVariant.getPrice());
                created.setQuantity(reqVariant.getQuantity());
                created.setSku("SKU-" + UUID.randomUUID().toString().substring(0, 8));
                created.setProduct(product);
                current.add(created);
                newlyAdded.add(created);
            }
        }

        return newlyAdded;
    }

    // DELETE
    @Caching(evict = {
            @CacheEvict(value = "product", key = "#productId"),
            @CacheEvict(value = "products", allEntries = true),
    })
    @Transactional
    public void delete(UUID productId) {
        Product product = findOrThrow(productId);
        repository.delete(product);
    }

    // =========================
    // STATUS / VISIBILITY
    // =========================

    @Caching(evict = {
            @CacheEvict(value = "product", key = "#productId"),
            @CacheEvict(value = "products", allEntries = true),
    })
    @Transactional
    public ProductResponseDTO updateStatus(UUID productId, ProductStatus status) {
        Product product = findOrThrow(productId);
        product.setStatus(status);
        return mapper.toDto(repository.save(product));
    }

    @Caching(evict = {
            @CacheEvict(value = "product", key = "#productId"),
            @CacheEvict(value = "products", allEntries = true),
    })
    @Transactional
    public ProductResponseDTO updateVisibility(UUID productId, ProductVisibility visibility) {
        Product product = findOrThrow(productId);
        product.setVisibility(visibility);
        return mapper.toDto(repository.save(product));
    }

    // =========================
    // STATISTICS
    // =========================
    // Called from the product detail page (views) and, going forward, from
    // cart/wishlist/order-service via Feign whenever those actions happen —
    // that cross-service wiring is not part of this change and is a
    // separate, deliberate follow-up integration.

    @CacheEvict(value = "product", key = "#productId")
    @Transactional
    public void incrementViews(UUID productId) {
        Product product = findOrThrow(productId);
        product.setViews(product.getViews() + 1);
        repository.save(product);
    }

    @CacheEvict(value = "product", key = "#productId")
    @Transactional
    public void adjustWishlistCount(UUID productId, int delta) {
        Product product = findOrThrow(productId);
        product.setWishlistCount(Math.max(0, product.getWishlistCount() + delta));
        repository.save(product);
    }

    @CacheEvict(value = "product", key = "#productId")
    @Transactional
    public void adjustCartCount(UUID productId, int delta) {
        Product product = findOrThrow(productId);
        product.setCartCount(Math.max(0, product.getCartCount() + delta));
        repository.save(product);
    }

    @CacheEvict(value = "product", key = "#productId")
    @Transactional
    public void recordSale(UUID productId, int quantity) {
        Product product = findOrThrow(productId);
        product.setSalesCount(product.getSalesCount() + quantity);
        repository.save(product);
    }

    // =========================
    // INVENTORY SYNC
    // =========================
    // inventory-service owns quantityAvailable; this makes Product/Variant.quantity
    // (what the storefront actually reads) a mirror of it instead of an
    // independently-editable copy that can drift — that drift was the
    // original bug ("Inventory Available = 10, Product Quantity = 50").
    @CacheEvict(value = "product", key = "#productId")
    @Transactional
    public void syncQuantityFromInventory(UUID productId, Long variantId, Integer quantityAvailable) {
        Product product = findOrThrow(productId);

        if (variantId == null) {
            product.setQuantity(quantityAvailable);
            product.setInStock(quantityAvailable != null && quantityAvailable > 0);
        } else {
            ProductVariant variant = product.getVariants().stream()
                    .filter(v -> variantId.equals(v.getId()))
                    .findFirst()
                    .orElseThrow(() -> new ProductNotFoundException(productId));
            variant.setQuantity(quantityAvailable);
            // Simple products use `inStock` directly; variant products are
            // considered in stock as long as at least one variant has stock.
            product.setInStock(product.getVariants().stream()
                    .anyMatch(v -> v.getQuantity() != null && v.getQuantity() > 0));
        }

        repository.save(product);
    }

    // =========================
    // HELPERS
    // =========================

    private Product findOrThrow(UUID productId) {
        return repository.findByProductId(productId)
                .orElseThrow(() -> new ProductNotFoundException(productId));
    }

    private String generateSlug(String name) {
        return name.toLowerCase().replace(" ", "-")
                + "-" + UUID.randomUUID().toString().substring(0, 5);
    }
}
