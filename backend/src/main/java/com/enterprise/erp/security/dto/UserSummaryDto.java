package com.enterprise.erp.security.dto;

import java.util.List;

public record UserSummaryDto(
        Long id,
        String username,
        String email,
        String fullName,
        boolean active,
        List<String> roles
) {}
