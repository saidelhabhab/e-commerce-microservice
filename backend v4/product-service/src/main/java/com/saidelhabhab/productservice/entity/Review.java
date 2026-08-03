package com.saidelhabhab.productservice.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(
        name = "reviews",
        // Belt and suspenders alongside the service-layer "already
        // reviewed? then update instead" check — a DB constraint means two
        // concurrent create requests for the same customer+product can't
        // both slip through as separate rows even under a race.
        uniqueConstraints = @UniqueConstraint(columnNames = {"product_id", "customer_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "product_id", nullable = false)
    private UUID productId;

    @Column(name = "customer_id", nullable = false)
    private UUID customerId;

    // Snapshot at review time, same rationale as OrderItem.productName in
    // order-service — display doesn't need a live call to user-service.
    private String customerName;

    private int rating;

    private String title;

    @Column(length = 2000)
    private String comment;

    private boolean verifiedPurchase;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
