package com.corebank.loan.domain;

import java.time.Instant;
import java.util.UUID;

public record LoanRejectedEvent(
        UUID loanId,
        UUID customerId,
        Instant timestamp
) {}
