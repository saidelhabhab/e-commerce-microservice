package com.saidelhabhab.inventoryservice.repository;

import com.saidelhabhab.inventoryservice.entity.Inventory;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;
import java.util.UUID;

public interface InventoryRepository extends JpaRepository<Inventory,UUID> {


    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Inventory> findByProductIdAndVariantIdIsNull(UUID productId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Inventory> findByProductIdAndVariantId(UUID productId, Long variantId);

}