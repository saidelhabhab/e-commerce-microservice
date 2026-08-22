package com.saidelhabhab.productservice.dto;

import com.saidelhabhab.productservice.enums.ProductCategory;
import com.saidelhabhab.productservice.enums.ProductVisibility;
import com.saidelhabhab.productservice.enums.TaxClass;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ProductResponseDTO {

    // =========================
    // IDENTIFIERS
    // =========================
    private UUID productId;
    private String barcode;

    // =========================
    // BASIC INFO
    // =========================
    private String name;
    private String slug;
    private String description;
    private String brand;

    // =========================
    // PRICING
    // =========================
    private BigDecimal price;
    private BigDecimal oldPrice;
    private BigDecimal discount;

    // 💡 مهم: price محسوب (min variant أو product)
    private BigDecimal effectivePrice;

    // =========================
    // STOCK
    // =========================
    private boolean inStock;
    private Integer quantity;

    // 💡 مجموع الكمية (variants)
    private int totalQuantity;

    // =========================
    // CLASSIFICATION
    // =========================
    private ProductCategory category;
    private TaxClass taxClass;
    private String status;
    private ProductVisibility visibility;

    // =========================
    // VARIANTS
    // =========================
    private boolean hasVariants;
    private List<ProductVariantDTO> variants;

    // =========================
    // IMAGES
    // =========================

    // The thumbnail to use everywhere a single image is needed.
    private String mainImage;

    // Legacy flat URL — kept for existing clients (list/search/wishlist/cart/
    // orders results) that only expect a single string; equals mainImage.
    private String imageUrl;

    // Full ordered gallery with id/altText/displayOrder/isPrimary, for PDP
    // and admin image management.
    private List<ProductImageDTO> images;

    // =========================
    // MARKETING
    // =========================
    private boolean isFeatured;
    private boolean isNew;
    private boolean isBestSeller;

    // =========================
    // RATING & STATISTICS
    // =========================
    private Double averageRating;
    private int ratingCount;
    // Only populated by getById() (product detail page) — computing this
    // for every row of getAll()/search results would be an extra grouped
    // query per product, and list views only ever show the stars average,
    // not the breakdown bars.
    private java.util.Map<Integer, Long> ratingDistribution;
    private long views;
    private int wishlistCount;
    private int cartCount;
    private int salesCount;

    // =========================
    // SEO
    // =========================
    private String metaTitle;
    private String metaDescription;

    // =========================
    // SEARCH
    // =========================
    private List<String> keywords;

    // =========================
    // AUDIT
    // =========================
    private String createdAt;
    private String updatedAt;
}