package com.corebank.loan.api;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record LoanResponse(
        UUID id,
        BigDecimal requestedAmount,
        int termMonths,
        String loanStatus,
        Short aiRiskScore,
        String aiRiskLevel,
        String aiRiskSummary,
        String aiRecommendation,
        Instant createdAt,
        Instant reviewedAt
) {}
