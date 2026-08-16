package com.corebank.customer.api;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record CustomerResponse(
        UUID id,
        String firstName,
        String lastName,
        String identityNumber,
        String phoneNumber,
        BigDecimal monthlyIncome,
        String kycStatus,
        Instant createdAt
) {}
