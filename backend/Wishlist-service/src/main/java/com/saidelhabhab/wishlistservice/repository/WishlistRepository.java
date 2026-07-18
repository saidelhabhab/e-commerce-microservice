package com.saidelhabhab.wishlistservice.repository;

import com.saidelhabhab.wishlistservice.entity.Wishlist;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WishlistRepository extends JpaRepository<Wishlist, Long> {

    List<Wishlist> findByCustomerId(UUID customerId);

    Optional<Wishlist> findByCustomerIdAndProductId(UUID customerId, UUID productId);
}