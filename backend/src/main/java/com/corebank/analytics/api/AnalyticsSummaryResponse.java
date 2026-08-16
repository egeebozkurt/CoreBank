package com.corebank.analytics.api;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record AnalyticsSummaryResponse(
        long totalCustomers,
        long pendingKycCount,
        long approvedKycCount,
        long totalLoanApplications,
        BigDecimal totalApprovedLoanVolume,
        Map<String, Long> riskDistribution,
        Map<String, Long> loanStatusSummary,
        List<HighRiskLoanItem> highRiskLoans
) {
    public record HighRiskLoanItem(
            String id,
            String customerFirstName,
            String customerLastName,
            BigDecimal requestedAmount,
            int termMonths,
            Short aiRiskScore,
            String aiRiskSummary,
            String createdAt
    ) {}
}
