package com.saidelhabhab.userservice.controller;

import com.saidelhabhab.userservice.dto.AddressDTO;
import com.saidelhabhab.userservice.dto.AddressRequestDTO;
import com.saidelhabhab.userservice.service.AddressService;
import com.saidelhabhab.userservice.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users/addresses")
@RequiredArgsConstructor
public class AddressController {

    private final AddressService addressService;
    private final UserService userService;

    @GetMapping
    public List<AddressDTO> list(@AuthenticationPrincipal Jwt jwt) {
        return addressService.list(resolveCustomerId(jwt));
    }

    @GetMapping("/{id}")
    public AddressDTO get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return addressService.get(resolveCustomerId(jwt), id);
    }

    @PostMapping
    public AddressDTO create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AddressRequestDTO dto) {
        return addressService.create(resolveCustomerId(jwt), dto);
    }

    @PutMapping("/{id}")
    public AddressDTO update(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID id,
            @Valid @RequestBody AddressRequestDTO dto
    ) {
        return addressService.update(resolveCustomerId(jwt), id, dto);
    }

    @DeleteMapping("/{id}")
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        addressService.delete(resolveCustomerId(jwt), id);
    }

    @PutMapping("/{id}/default")
    public AddressDTO setDefault(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return addressService.setDefault(resolveCustomerId(jwt), id);
    }

    private UUID resolveCustomerId(Jwt jwt) {
        return userService.resolveCustomerRef(jwt.getSubject()).getId();
    }
}
