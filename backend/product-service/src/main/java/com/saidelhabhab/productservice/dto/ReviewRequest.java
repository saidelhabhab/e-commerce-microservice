package com.saidelhabhab.productservice.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Input body for POST /api/reviews and PUT /api/reviews/{id}. */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReviewRequest {

    // Required for POST (which product this review is for); ignored for
    // PUT, where the path {id} already identifies the review. Deliberately
    // not @NotNull here — validated explicitly in ReviewService.create()
    // instead, so PUT callers aren't forced to resend a value that means
    // nothing on that endpoint.
    private java.util.UUID productId;

    @NotNull
    @Min(1)
    @Max(5)
    private Integer rating;

    @NotBlank
    @Size(max = 150)
    private String title;

    @NotBlank
    @Size(max = 2000)
    private String comment;
}
