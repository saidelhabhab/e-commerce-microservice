package com.saidelhabhab.cartservice.repository;

import com.saidelhabhab.cartservice.entity.Cart;
import com.saidelhabhab.cartservice.enums.CartStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CartRepository extends JpaRepository<Cart, UUID> {

    Optional<Cart> findByCustomerIdAndStatus(
            UUID customerId,
            CartStatus status
    );

}