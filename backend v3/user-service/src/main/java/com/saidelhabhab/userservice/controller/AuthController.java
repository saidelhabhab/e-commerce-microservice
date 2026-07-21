package com.saidelhabhab.userservice.controller;

import com.saidelhabhab.userservice.dto.RegisterRequestDTO;
import com.saidelhabhab.userservice.service.KeycloakUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/public/auth")
@RequiredArgsConstructor
public class AuthController {

    private final KeycloakUserService service;

    @PostMapping("/register")
    public String register(
            @RequestBody RegisterRequestDTO dto
    ) {

        service.register(dto);

        return "User created successfully";
    }
}