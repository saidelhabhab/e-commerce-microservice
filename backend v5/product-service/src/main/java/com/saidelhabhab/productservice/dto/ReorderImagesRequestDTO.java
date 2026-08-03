package com.saidelhabhab.productservice.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

/**
 * imageIds is the full list of a product's image IDs in the desired
 * display order (first = displayOrder 0). Must include every image
 * currently belonging to the product, exactly once.
 */
@Data
public class ReorderImagesRequestDTO {

    @NotEmpty
    private List<Long> imageIds;
}
