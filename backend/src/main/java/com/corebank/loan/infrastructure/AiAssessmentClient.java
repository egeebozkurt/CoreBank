package com.corebank.loan.infrastructure;

import com.corebank.loan.domain.LoanApplication;

public interface AiAssessmentClient {
    AiAssessmentResult assess(LoanApplication loan);
}
