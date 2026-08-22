package com.saidelhabhab.userservice.service;

import com.saidelhabhab.userservice.dto.AddressDTO;
import com.saidelhabhab.userservice.dto.AddressRequestDTO;
import com.saidelhabhab.userservice.entity.CustomerAddress;
import com.saidelhabhab.userservice.mapper.AddressMapper;
import com.saidelhabhab.userservice.repository.AddressRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AddressService {

    private final AddressRepository repository;
    private final AddressMapper mapper;

    @Transactional(readOnly = true)
    public java.util.List<AddressDTO> list(UUID customerId) {
        return mapper.toDtoList(repository.findByCustomerIdOrderByCreatedAtDesc(customerId));
    }

    @Transactional(readOnly = true)
    public AddressDTO get(UUID customerId, UUID addressId) {
        return mapper.toDto(findOwned(customerId, addressId));
    }

    @Transactional
    public AddressDTO create(UUID customerId, AddressRequestDTO dto) {

        // The customer's very first address is always the default — there's
        // no meaningful "non-default" state when it's the only one on file.
        boolean noExistingAddresses = repository.countByCustomerId(customerId) == 0;
        boolean makeDefault = dto.isDefault() || noExistingAddresses;

        if (makeDefault) {
            clearExistingDefault(customerId);
        }

        CustomerAddress address = CustomerAddress.builder()
                .customerId(customerId)
                .fullName(dto.getFullName())
                .phone(dto.getPhone())
                .addressLine1(dto.getAddressLine1())
                .addressLine2(dto.getAddressLine2())
                .city(dto.getCity())
                .state(dto.getState())
                .postalCode(dto.getPostalCode())
                .country(dto.getCountry())
                .isDefault(makeDefault)
                .build();

        return mapper.toDto(repository.save(address));
    }

    @Transactional
    public AddressDTO update(UUID customerId, UUID addressId, AddressRequestDTO dto) {

        CustomerAddress address = findOwned(customerId, addressId);

        if (dto.isDefault() && !address.isDefault()) {
            clearExistingDefault(customerId);
            address.setDefault(true);
        }

        address.setFullName(dto.getFullName());
        address.setPhone(dto.getPhone());
        address.setAddressLine1(dto.getAddressLine1());
        address.setAddressLine2(dto.getAddressLine2());
        address.setCity(dto.getCity());
        address.setState(dto.getState());
        address.setPostalCode(dto.getPostalCode());
        address.setCountry(dto.getCountry());

        return mapper.toDto(repository.save(address));
    }

    @Transactional
    public void delete(UUID customerId, UUID addressId) {

        CustomerAddress address = findOwned(customerId, addressId);
        boolean wasDefault = address.isDefault();

        repository.delete(address);

        // Never leave the customer without a default while addresses still
        // exist — promote the most recently added remaining one.
        if (wasDefault) {
            repository.findByCustomerIdOrderByCreatedAtDesc(customerId)
                    .stream()
                    .findFirst()
                    .ifPresent(next -> {
                        next.setDefault(true);
                        repository.save(next);
                    });
        }
    }

    @Transactional
    public AddressDTO setDefault(UUID customerId, UUID addressId) {

        CustomerAddress address = findOwned(customerId, addressId);

        if (!address.isDefault()) {
            clearExistingDefault(customerId);
            address.setDefault(true);
            address = repository.save(address);
        }

        return mapper.toDto(address);
    }

    /**
     * Used only by the internal Feign endpoint order-service calls to
     * snapshot the chosen shipping address into an Order at checkout time —
     * mirrors how ProductClient is used there to fetch the authoritative
     * price/name instead of trusting whatever the client sends.
     */
    @Transactional(readOnly = true)
    public AddressDTO getForOrderSnapshot(UUID customerId, UUID addressId) {
        return mapper.toDto(findOwned(customerId, addressId));
    }

    private CustomerAddress findOwned(UUID customerId, UUID addressId) {
        return repository.findByIdAndCustomerId(addressId, customerId)
                .orElseThrow(() -> new RuntimeException("Address not found"));
    }

    private void clearExistingDefault(UUID customerId) {
        repository.findByCustomerIdAndIsDefaultTrue(customerId)
                .ifPresent(existing -> {
                    existing.setDefault(false);
                    repository.save(existing);
                });
    }
}
