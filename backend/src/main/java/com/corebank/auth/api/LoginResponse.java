package com.corebank.auth.api;

public record LoginResponse(
        String token,
        String role
) {}
