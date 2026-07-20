package com.saidelhabhab.userservice.controller;

import com.saidelhabhab.userservice.dto.UpdateUserProfileDTO;
import com.saidelhabhab.userservice.dto.UserProfileDTO;
import com.saidelhabhab.userservice.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService service;


    @PostMapping("/init")
    public UserProfileDTO init(@AuthenticationPrincipal Jwt jwt) {

        return service.createFromKeycloak(
                jwt.getSubject(),
                jwt.getClaim("preferred_username"),
                jwt.getClaim("email"),
                jwt.getClaim("given_name"),
                jwt.getClaim("family_name")
        );
    }

    @GetMapping("/me")
    public UserProfileDTO me(@AuthenticationPrincipal Jwt jwt) {

        return service.getMyProfile(jwt.getSubject());
    }

    @PutMapping("/me")
    public UserProfileDTO update(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody UserProfileDTO dto
    ) {

        return service.updateProfile(jwt.getSubject(), dto);
    }



    @PreAuthorize("hasRole('client_user')")
    @GetMapping
    public String hello() {
        return  "hello from spring boot and keycloak";
    }

    @GetMapping("/roles")
    public Object roles(Authentication authentication) {

        return authentication.getAuthorities();
    }
}