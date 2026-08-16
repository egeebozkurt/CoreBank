package com.corebank.loan.domain;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record LoanApprovedEvent(
        UUID loanId,
        UUID customerId,
        BigDecimal amount,
        Instant timestamp
) {}
