package com.saidelhabhab.productservice.service;

import com.saidelhabhab.productservice.dto.ProductImageDTO;
import com.saidelhabhab.productservice.dto.ProductImageRequestDTO;
import com.saidelhabhab.productservice.entity.Product;
import com.saidelhabhab.productservice.entity.ProductImage;
import com.saidelhabhab.productservice.exception.ProductImageNotFoundException;
import com.saidelhabhab.productservice.exception.ProductNotFoundException;
import com.saidelhabhab.productservice.mapper.ProductMapper;
import com.saidelhabhab.productservice.repository.ProductImageRepository;
import com.saidelhabhab.productservice.repository.ProductRepository;
import com.saidelhabhab.productservice.storage.ImageStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Owns the product image gallery: add / replace / delete / reorder, and
 * keeps Product.mainImage pointed at whichever image is currently primary
 * so every other place that reads mainImage (list, search, cart, wishlist,
 * orders, home page) stays correct without duplicating this logic.
 *
 * Images can arrive two ways: a JSON body carrying an already-hosted
 * imageUrl (external URL, or a URL from a prior upload), or a real file
 * upload handled here via ImageStorageService — this class doesn't care
 * which storage backend that is, only that it hands back a URL.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ProductImageService {

    private static final String PRODUCT_IMAGES_SUBFOLDER = "products";

    private final ProductRepository productRepository;
    private final ProductImageRepository imageRepository;
    private final ProductMapper mapper;
    private final ImageStorageService imageStorageService;

    @Transactional(readOnly = true)
    public List<ProductImageDTO> list(UUID productId) {
        Product product = getProductOrThrow(productId);
        return mapper.mapImages(product.getImages());
    }

    @CacheEvict(value = "product", key = "#productId")
    public ProductImageDTO add(UUID productId, ProductImageRequestDTO dto) {
        Product product = getProductOrThrow(productId);

        int nextOrder = dto.getDisplayOrder() != null
                ? dto.getDisplayOrder()
                : nextDisplayOrder(product);

        ProductImage image = ProductImage.builder()
                .imageUrl(dto.getImageUrl())
                .altText(dto.getAltText())
                .displayOrder(nextOrder)
                .isPrimary(dto.isPrimary())
                .product(product)
                .build();

        ProductImage saved = imageRepository.save(image);

        // First image on a product becomes primary automatically, even if
        // the caller didn't ask — a product should never have zero images
        // once one exists but no mainImage set.
        boolean shouldBePrimary = dto.isPrimary() || product.getMainImage() == null;

        if (shouldBePrimary) {
            promoteToPrimary(product, saved);
        }

        return mapper.toImageDto(saved);
    }

    /**
     * Upload-based counterpart to add(): stores the actual file via
     * ImageStorageService, then hands off to add() so primary-detection
     * and displayOrder assignment stay in exactly one place regardless of
     * whether the image arrived as an uploaded file or a JSON imageUrl.
     */
    @CacheEvict(value = "product", key = "#productId")
    public ProductImageDTO uploadNew(UUID productId, MultipartFile file, String altText, Integer displayOrder, boolean isPrimary) {
        String imageUrl = imageStorageService.store(file, PRODUCT_IMAGES_SUBFOLDER);

        ProductImageRequestDTO dto = new ProductImageRequestDTO();
        dto.setImageUrl(imageUrl);
        dto.setAltText(altText);
        dto.setDisplayOrder(displayOrder);
        dto.setPrimary(isPrimary);

        return add(productId, dto);
    }


    @CacheEvict(value = "product", key = "#productId")
    public ProductImageDTO update(UUID productId, Long imageId, ProductImageRequestDTO dto) {
        Product product = getProductOrThrow(productId);
        ProductImage image = getImageOrThrow(product, imageId);

        image.setImageUrl(dto.getImageUrl());
        image.setAltText(dto.getAltText());

        if (dto.getDisplayOrder() != null) {
            image.setDisplayOrder(dto.getDisplayOrder());
        }

        ProductImage saved = imageRepository.save(image);

        if (dto.isPrimary()) {
            promoteToPrimary(product, saved);
        } else if (image.isPrimary()) {
            // Was primary, caller explicitly un-set it — mainImage still
            // needs to point somewhere as long as other images exist.
            product.setMainImage(saved.getImageUrl());
        }

        return mapper.toImageDto(saved);
    }

    /**
     * Upload-based counterpart to update(): stores the new file, then
     * deletes the old physical file (only if it was one we stored — an
     * external imageUrl is left untouched) once the new one is safely on
     * disk, so a failed upload never leaves the image without a file.
     */
    @CacheEvict(value = "product", key = "#productId")
    public ProductImageDTO replaceWithFile(UUID productId, Long imageId, MultipartFile file, String altText, Integer displayOrder, boolean isPrimary) {
        Product product = getProductOrThrow(productId);
        ProductImage image = getImageOrThrow(product, imageId);
        String oldImageUrl = image.getImageUrl();

        String newImageUrl = imageStorageService.store(file, PRODUCT_IMAGES_SUBFOLDER);

        ProductImageRequestDTO dto = new ProductImageRequestDTO();
        dto.setImageUrl(newImageUrl);
        dto.setAltText(altText);
        dto.setDisplayOrder(displayOrder);
        dto.setPrimary(isPrimary);

        ProductImageDTO result = update(productId, imageId, dto);

        imageStorageService.deleteIfManaged(oldImageUrl);

        return result;
    }

    @CacheEvict(value = "product", key = "#productId")
    public ProductImageDTO setPrimary(UUID productId, Long imageId) {
        Product product = getProductOrThrow(productId);
        ProductImage image = getImageOrThrow(product, imageId);
        promoteToPrimary(product, image);
        return mapper.toImageDto(image);
    }

    @CacheEvict(value = "product", key = "#productId")
    public void delete(UUID productId, Long imageId) {
        Product product = getProductOrThrow(productId);
        ProductImage image = getImageOrThrow(product, imageId);
        String imageUrl = image.getImageUrl();

        boolean wasPrimary = image.isPrimary();
        product.getImages().remove(image);

        imageStorageService.deleteIfManaged(imageUrl);

        if (wasPrimary) {
            product.getImages().stream()
                    .min(Comparator.comparing(ProductImage::getDisplayOrder, Comparator.nullsLast(Integer::compareTo)))
                    .ifPresentOrElse(
                            next -> promoteToPrimary(product, next),
                            () -> product.setMainImage(null)
                    );
        }
    }

    @CacheEvict(value = "product", key = "#productId")
    public List<ProductImageDTO> reorder(UUID productId, List<Long> orderedImageIds) {
        Product product = getProductOrThrow(productId);
        List<ProductImage> images = product.getImages();

        if (orderedImageIds.size() != images.size()
                || !orderedImageIds.containsAll(images.stream().map(ProductImage::getId).collect(Collectors.toList()))) {
            throw new IllegalArgumentException(
                    "imageIds must include every image belonging to this product exactly once");
        }

        for (int position = 0; position < orderedImageIds.size(); position++) {
            Long imageId = orderedImageIds.get(position);
            ProductImage image = getImageOrThrow(product, imageId);
            image.setDisplayOrder(position);
        }

        return mapper.mapImages(images);
    }

    private void promoteToPrimary(Product product, ProductImage newPrimary) {
        for (ProductImage image : product.getImages()) {
            if (!image.getId().equals(newPrimary.getId())) {
                image.setPrimary(false);
            }
        }
        newPrimary.setPrimary(true);
        product.setMainImage(newPrimary.getImageUrl());
    }

    private int nextDisplayOrder(Product product) {
        if (product.getImages() == null || product.getImages().isEmpty()) {
            return 0;
        }
        return product.getImages().stream()
                .map(ProductImage::getDisplayOrder)
                .filter(java.util.Objects::nonNull)
                .max(Integer::compareTo)
                .orElse(-1) + 1;
    }

    /**
     * Used by ProductService.update() so a product edit never wipes and
     * recreates the whole gallery. Images with an id are matched against
     * the product's current images and updated in place; images without
     * an id are new and get appended; any existing image whose id is not
     * present in {@code requested} is removed. Ids/creation timestamps of
     * unchanged images are preserved.
     */
    @CacheEvict(value = "product", key = "#productId")
    public List<ProductImageDTO> syncImages(UUID productId, List<ProductImageRequestDTO> requested) {
        Product product = getProductOrThrow(productId);

        if (requested == null) {
            // Caller didn't mention images at all in this update — leave
            // the existing gallery untouched.
            return mapper.mapImages(product.getImages());
        }

        List<ProductImage> current = product.getImages();

        java.util.Set<Long> keepIds = requested.stream()
                .map(ProductImageRequestDTO::getId)
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toSet());

        List<ProductImage> removed = current.stream()
                .filter(img -> !keepIds.contains(img.getId()))
                .collect(Collectors.toList());

        current.removeIf(img -> !keepIds.contains(img.getId()));
        removed.forEach(img -> imageStorageService.deleteIfManaged(img.getImageUrl()));

        ProductImage explicitPrimary = null;

        for (ProductImageRequestDTO req : requested) {
            if (req.getId() != null) {
                ProductImage existing = getImageOrThrow(product, req.getId());
                existing.setImageUrl(req.getImageUrl());
                existing.setAltText(req.getAltText());
                if (req.getDisplayOrder() != null) {
                    existing.setDisplayOrder(req.getDisplayOrder());
                }
                if (req.isPrimary()) {
                    explicitPrimary = existing;
                }
            } else {
                ProductImage created = ProductImage.builder()
                        .imageUrl(req.getImageUrl())
                        .altText(req.getAltText())
                        .displayOrder(req.getDisplayOrder() != null ? req.getDisplayOrder() : nextDisplayOrder(product))
                        .isPrimary(req.isPrimary())
                        .product(product)
                        .build();
                current.add(imageRepository.save(created));
                if (req.isPrimary()) {
                    explicitPrimary = created;
                }
            }
        }

        if (explicitPrimary != null) {
            promoteToPrimary(product, explicitPrimary);
        } else if (current.stream().noneMatch(ProductImage::isPrimary) && !current.isEmpty()) {
            // Whatever was primary got removed and nothing new claimed it —
            // fall back to the first remaining image so mainImage stays valid.
            promoteToPrimary(product, current.get(0));
        } else if (current.isEmpty()) {
            product.setMainImage(null);
        }

        return mapper.mapImages(current);
    }

    private Product getProductOrThrow(UUID productId) {
        return productRepository.findByProductId(productId)
                .orElseThrow(() -> new ProductNotFoundException(productId));
    }

    private ProductImage getImageOrThrow(Product product, Long imageId) {
        return product.getImages().stream()
                .filter(img -> img.getId().equals(imageId))
                .findFirst()
                .orElseThrow(() -> new ProductImageNotFoundException(imageId));
    }
}
