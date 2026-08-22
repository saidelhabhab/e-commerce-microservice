package com.saidelhabhab.userservice.repository;

import com.saidelhabhab.userservice.entity.CustomerAddress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AddressRepository extends JpaRepository<CustomerAddress, UUID> {

    List<CustomerAddress> findByCustomerIdOrderByCreatedAtDesc(UUID customerId);

    // Ownership check baked into the query — the controller layer never
    // trusts a bare address id, only one scoped to the resolved customerId.
    Optional<CustomerAddress> findByIdAndCustomerId(UUID id, UUID customerId);

    Optional<CustomerAddress> findByCustomerIdAndIsDefaultTrue(UUID customerId);

    long countByCustomerId(UUID customerId);
}
