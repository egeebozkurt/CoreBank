package com.corebank.loan.api;

import java.time.Instant;
import java.util.UUID;

public record LoanDecisionResponse(
        UUID id,
        String loanStatus,
        UUID reviewedBy,
        Instant reviewedAt
) {}
