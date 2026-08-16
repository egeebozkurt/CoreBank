package com.corebank.loan.domain;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record LoanApplicationSubmittedEvent(
        UUID loanId,
        UUID customerId,
        BigDecimal requestedAmount,
        int termMonths,
        Instant timestamp
) {}
