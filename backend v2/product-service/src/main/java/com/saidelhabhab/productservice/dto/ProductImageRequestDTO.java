package com.saidelhabhab.productservice.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ProductImageRequestDTO {

    // Present when this entry refers to an existing image during an update
    // (so it can be matched and edited in place); omitted/null for a brand
    // new image being added.
    private Long id;

    @NotBlank
    private String imageUrl;

    private String altText;

    // Optional — if omitted, the image is appended after the current last one.
    private Integer displayOrder;

    // Optional — if true, this image becomes the product's mainImage and any
    // previously-primary image for the same product is demoted.
    private boolean isPrimary;
}
