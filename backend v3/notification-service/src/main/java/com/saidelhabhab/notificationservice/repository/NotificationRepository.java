package com.saidelhabhab.notificationservice.repository;

import com.saidelhabhab.notificationservice.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, UUID> {

    Page<Notification> findByCustomerIdOrderByCreatedAtDesc(UUID customerId, Pageable pageable);

    Page<Notification> findByCustomerIdAndReadFlagOrderByCreatedAtDesc(
            UUID customerId, Boolean readFlag, Pageable pageable);

    long countByCustomerIdAndReadFlagFalse(UUID customerId);

    boolean existsByIdAndCustomerId(UUID id, UUID customerId);

    Optional<Notification> findByIdAndCustomerId(UUID id, UUID customerId);

    void deleteByCustomerId(UUID customerId);

    // Bulk update in one round trip instead of loading every unread row,
    // flipping the flag in memory, and saving each one back.
    @Modifying
    @Query("update Notification n set n.readFlag = true " +
            "where n.customerId = :customerId and n.readFlag = false")
    int markAllAsReadForCustomer(@Param("customerId") UUID customerId);
}
