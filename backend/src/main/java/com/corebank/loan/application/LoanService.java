package com.corebank.loan.application;

import com.corebank.common.BusinessException;
import com.corebank.common.ErrorCode;
import com.corebank.customer.application.CustomerService;
import com.corebank.customer.domain.Customer;
import com.corebank.loan.api.*;
import com.corebank.loan.domain.*;
import com.corebank.loan.infrastructure.AiAssessmentClient;
import com.corebank.loan.infrastructure.AiAssessmentResult;
import com.corebank.loan.infrastructure.LoanApplicationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class LoanService {

    private static final Logger log = LoggerFactory.getLogger(LoanService.class);
    private static final int MAX_AI_ATTEMPTS = 3;
    private static final long[] RETRY_DELAYS_SECONDS = {5, 30};

    private final LoanApplicationRepository loanRepository;
    private final CustomerService customerService;
    private final AiAssessmentClient aiClient;
    private final ApplicationEventPublisher eventPublisher;

    public LoanService(LoanApplicationRepository loanRepository, CustomerService customerService,
                       AiAssessmentClient aiClient, ApplicationEventPublisher eventPublisher) {
        this.loanRepository = loanRepository;
        this.customerService = customerService;
        this.aiClient = aiClient;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public LoanApplyResponse apply(UUID userId, LoanApplyRequest request) {
        Customer customer = customerService.getCustomerByUserId(userId);
        if (!customer.isApproved()) {
            throw new BusinessException(ErrorCode.KYC_NOT_APPROVED);
        }

        LoanApplication loan = new LoanApplication(
                customer.getId(), request.requestedAmount(), request.termMonths()
        );

        try {
            loanRepository.save(loan);
            loanRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new BusinessException(ErrorCode.ACTIVE_LOAN_APPLICATION_EXISTS);
        }

        eventPublisher.publishEvent(new LoanApplicationSubmittedEvent(
                loan.getId(), customer.getId(), loan.getRequestedAmount(), loan.getTermMonths(), Instant.now()
        ));

        triggerAiAssessment(loan);

        return new LoanApplyResponse(loan.getId(), loan.getLoanStatus().name(), loan.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public List<LoanResponse> getMyLoans(UUID userId) {
        Customer customer = customerService.getCustomerByUserId(userId);
        return loanRepository.findByCustomerId(customer.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<LoanReviewQueueResponse> getReviewQueue() {
        return loanRepository.findByLoanStatus(LoanStatus.AI_REVIEWED).stream()
                .map(loan -> {
                    Customer c = customerService.getCustomerById(loan.getCustomerId());
                    return new LoanReviewQueueResponse(
                            loan.getId(), c.getFirstName(), c.getLastName(),
                            loan.getRequestedAmount(), loan.getTermMonths(),
                            loan.getAiRiskScore(),
                            loan.getAiRiskLevel() != null ? loan.getAiRiskLevel().name() : null,
                            loan.getAiRiskSummary(),
                            loan.getAiRecommendation() != null ? loan.getAiRecommendation().name() : null,
                            loan.getCreatedAt()
                    );
                })
                .toList();
    }

    @Transactional
    public LoanDecisionResponse approveLoan(UUID loanId, UUID staffUserId) {
        LoanApplication loan = loanRepository.findByIdForUpdate(loanId)
                .orElseThrow(() -> new BusinessException(ErrorCode.LOAN_NOT_FOUND));

        if (loan.isTerminal()) {
            throw new BusinessException(ErrorCode.LOAN_ALREADY_FINALIZED);
        }

        loan.approve(staffUserId);
        loanRepository.save(loan);

        eventPublisher.publishEvent(new LoanApprovedEvent(loan.getId(), loan.getCustomerId(), loan.getRequestedAmount(), Instant.now()));

        return new LoanDecisionResponse(loan.getId(), loan.getLoanStatus().name(), loan.getReviewedBy(), loan.getReviewedAt());
    }

    @Transactional
    public LoanDecisionResponse rejectLoan(UUID loanId, UUID staffUserId) {
        LoanApplication loan = loanRepository.findByIdForUpdate(loanId)
                .orElseThrow(() -> new BusinessException(ErrorCode.LOAN_NOT_FOUND));

        if (loan.isTerminal()) {
            throw new BusinessException(ErrorCode.LOAN_ALREADY_FINALIZED);
        }

        loan.reject(staffUserId);
        loanRepository.save(loan);

        eventPublisher.publishEvent(new LoanRejectedEvent(loan.getId(), loan.getCustomerId(), Instant.now()));

        return new LoanDecisionResponse(loan.getId(), loan.getLoanStatus().name(), loan.getReviewedBy(), loan.getReviewedAt());
    }

    @Transactional
    public void triggerAiAssessment(LoanApplication loan) {
        if (loan.isTerminal()) return;
        if (loan.getAiRiskScore() != null) return;

        try {
            AiAssessmentResult result = aiClient.assess(loan);
            if (!result.isValid()) {
                handleAiFailure(loan, "AI returned invalid output");
                return;
            }
            loan.applyAiResult(result.riskScore(), result.riskLevel(), result.summary(), result.recommendation());
            loanRepository.save(loan);
        } catch (Exception e) {
            handleAiFailure(loan, e.getMessage() != null ? e.getMessage().substring(0, Math.min(e.getMessage().length(), 200)) : "Unknown error");
        }
    }

    @Transactional
    public void retryPendingAssessments() {
        List<LoanApplication> pendingRetries = loanRepository.findPendingRetries(Instant.now());
        for (LoanApplication loan : pendingRetries) {
            LoanApplication locked = loanRepository.findByIdForUpdate(loan.getId()).orElse(null);
            if (locked == null || locked.isTerminal()) continue;
            if (locked.getAiRiskScore() != null) continue;

            try {
                AiAssessmentResult result = aiClient.assess(locked);
                if (!result.isValid()) {
                    handleAiFailure(locked, "AI returned invalid output");
                    continue;
                }

                LoanApplication recheck = loanRepository.findByIdForUpdate(locked.getId()).orElse(null);
                if (recheck == null || recheck.isTerminal()) continue;

                recheck.applyAiResult(result.riskScore(), result.riskLevel(), result.summary(), result.recommendation());
                loanRepository.save(recheck);
            } catch (Exception e) {
                handleAiFailure(locked, e.getMessage() != null ? e.getMessage().substring(0, Math.min(e.getMessage().length(), 200)) : "Unknown error");
            }
        }
    }

    private void handleAiFailure(LoanApplication loan, String error) {
        int currentAttempt = loan.getAiAttemptCount() + 1;
        if (currentAttempt >= MAX_AI_ATTEMPTS) {
            loan.recordFinalAiFailure(error);
        } else {
            long delaySeconds = RETRY_DELAYS_SECONDS[currentAttempt - 1];
            loan.recordAiFailure(error, Instant.now().plusSeconds(delaySeconds));
        }
        loanRepository.save(loan);
    }

    private LoanResponse toResponse(LoanApplication loan) {
        return new LoanResponse(
                loan.getId(), loan.getRequestedAmount(), loan.getTermMonths(),
                loan.getLoanStatus().name(), loan.getAiRiskScore(),
                loan.getAiRiskLevel() != null ? loan.getAiRiskLevel().name() : null,
                loan.getAiRiskSummary(),
                loan.getAiRecommendation() != null ? loan.getAiRecommendation().name() : null,
                loan.getCreatedAt(), loan.getReviewedAt()
        );
    }
}
