package com.saidelhabhab.productservice.repository;

import com.saidelhabhab.productservice.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {

    Page<Review> findByProductIdOrderByCreatedAtDesc(UUID productId, Pageable pageable);

    Optional<Review> findByProductIdAndCustomerId(UUID productId, UUID customerId);

    Optional<Review> findByIdAndCustomerId(UUID id, UUID customerId);

    long countByProductId(UUID productId);

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.productId = :productId")
    Double averageRatingFor(@Param("productId") UUID productId);

    // Projection avoids pulling every review's full content just to build
    // the 5-row star breakdown.
    @Query("SELECT r.rating AS rating, COUNT(r) AS total FROM Review r " +
            "WHERE r.productId = :productId GROUP BY r.rating")
    List<RatingBucket> ratingDistributionFor(@Param("productId") UUID productId);

    interface RatingBucket {
        int getRating();
        long getTotal();
    }
}
