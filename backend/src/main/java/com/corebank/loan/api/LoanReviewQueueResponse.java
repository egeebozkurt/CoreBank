package com.corebank.loan.api;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record LoanReviewQueueResponse(
        UUID id,
        String customerFirstName,
        String customerLastName,
        BigDecimal requestedAmount,
        int termMonths,
        Short aiRiskScore,
        String aiRiskLevel,
        String aiRiskSummary,
        String aiRecommendation,
        Instant createdAt
) {}
