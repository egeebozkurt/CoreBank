package com.corebank.loan.application;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class AiRetryScheduler {

    private final LoanService loanService;

    public AiRetryScheduler(LoanService loanService) {
        this.loanService = loanService;
    }

    @Scheduled(fixedDelay = 1000)
    public void retryPendingAssessments() {
        loanService.retryPendingAssessments();
    }
}
