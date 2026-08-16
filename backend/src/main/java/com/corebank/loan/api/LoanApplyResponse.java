package com.corebank.loan.api;

import java.time.Instant;
import java.util.UUID;

public record LoanApplyResponse(
        UUID id,
        String loanStatus,
        Instant createdAt
) {}
