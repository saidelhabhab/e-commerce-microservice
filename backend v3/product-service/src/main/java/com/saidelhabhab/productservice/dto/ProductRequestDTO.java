package com.saidelhabhab.productservice.dto;

import com.saidelhabhab.productservice.enums.ProductCategory;
import com.saidelhabhab.productservice.enums.ProductStatus;
import com.saidelhabhab.productservice.enums.ProductVisibility;
import com.saidelhabhab.productservice.enums.TaxClass;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.List;

@Data
public class ProductRequestDTO {

    private String barcode;

    @NotBlank
    private String name;
    private String description;
    @Positive
    private BigDecimal price;

    private BigDecimal oldPrice;
    private BigDecimal discount;
    private boolean inStock;
    private Integer quantity;
    private String brand;
    @NotNull
    private ProductCategory category;
    private TaxClass taxClass;

    private List<ProductVariantDTO> variants;

    // Main + gallery images, created atomically with the product in this
    // same request. The first entry with isPrimary=true (or, if none is
    // marked, the first entry in the list) becomes Product.mainImage.
    // ProductImageController remains the way to add/replace/delete/reorder
    // images after creation.
    private List<ProductImageRequestDTO> images;

    // Optional on create (defaults to ACTIVE / PUBLIC); admins can also
    // change these via the dedicated PATCH /status and /visibility endpoints.
    private ProductStatus status;
    private ProductVisibility visibility;

    // SEO
    private String metaTitle;
    private String metaDescription;

}