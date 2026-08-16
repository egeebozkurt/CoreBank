package com.corebank.loan.infrastructure;

import com.corebank.loan.domain.AiRecommendation;
import com.corebank.loan.domain.AiRiskLevel;
import com.corebank.loan.domain.LoanApplication;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class MockAiAssessmentClient implements AiAssessmentClient {

    @Override
    public AiAssessmentResult assess(LoanApplication loan) {
        BigDecimal amount = loan.getRequestedAmount();

        if (amount.compareTo(new BigDecimal("10000")) <= 0) {
            return new AiAssessmentResult(
                    (short) 25, AiRiskLevel.LOW,
                    "Düşük tutarlı kredi talebi, risk seviyesi düşük.",
                    AiRecommendation.AUTO_APPROVE
            );
        } else if (amount.compareTo(new BigDecimal("100000")) <= 0) {
            return new AiAssessmentResult(
                    (short) 55, AiRiskLevel.MEDIUM,
                    "Orta tutarlı kredi talebi, manuel inceleme önerilir.",
                    AiRecommendation.MANUAL_REVIEW
            );
        } else {
            return new AiAssessmentResult(
                    (short) 85, AiRiskLevel.HIGH,
                    "Yüksek tutarlı kredi talebi, yüksek risk.",
                    AiRecommendation.AUTO_REJECT
            );
        }
    }
}
