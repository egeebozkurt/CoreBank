package com.corebank.loan.domain;

import java.time.Instant;
import java.util.UUID;

public record LoanApprovedEvent(
        UUID loanId,
        UUID customerId,
        Instant timestamp
) {}
