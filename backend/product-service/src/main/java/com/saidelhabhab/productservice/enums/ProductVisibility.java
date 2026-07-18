package com.saidelhabhab.productservice.enums;

/**
 * Controls where a product is allowed to surface, independent of its
 * lifecycle {@link ProductStatus}. A product can be ACTIVE but still not
 * ready to show on the storefront (e.g. staged ahead of a launch).
 */
public enum ProductVisibility {
    // Shown everywhere: catalogue, search, recommendations, home page.
    PUBLIC,
    // Only visible to admins (e.g. draft / staged products).
    PRIVATE,
    // Exists and is purchasable via direct link, but excluded from
    // listings, search and recommendations (e.g. unlisted promo items).
    HIDDEN
}
