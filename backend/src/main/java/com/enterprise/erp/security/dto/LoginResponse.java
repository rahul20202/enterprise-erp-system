package com.enterprise.erp.security.dto;

public record LoginResponse(
        String token,
        String tokenType,
        long expiresInMs,
        UserSummaryDto user
) {}
