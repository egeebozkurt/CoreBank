package com.corebank.loan.infrastructure;

import com.corebank.loan.domain.AiRecommendation;
import com.corebank.loan.domain.AiRiskLevel;

public record AiAssessmentResult(
        short riskScore,
        AiRiskLevel riskLevel,
        String summary,
        AiRecommendation recommendation
) {
    public boolean isValid() {
        return riskScore >= 1 && riskScore <= 100
                && riskLevel != null
                && summary != null && !summary.isBlank()
                && recommendation != null;
    }
}
