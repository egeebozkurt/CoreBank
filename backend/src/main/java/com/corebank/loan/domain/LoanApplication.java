package com.corebank.loan.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "loan_applications")
public class LoanApplication {

    @Id
    private UUID id;

    @Column(name = "customer_id", nullable = false)
    private UUID customerId;

    @Column(name = "requested_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal requestedAmount;

    @Column(name = "term_months", nullable = false)
    private int termMonths;

    @Enumerated(EnumType.STRING)
    @Column(name = "loan_status", nullable = false)
    private LoanStatus loanStatus;

    @Column(name = "ai_risk_score")
    private Short aiRiskScore;

    @Enumerated(EnumType.STRING)
    @Column(name = "ai_risk_level")
    private AiRiskLevel aiRiskLevel;

    @Column(name = "ai_risk_summary")
    private String aiRiskSummary;

    @Enumerated(EnumType.STRING)
    @Column(name = "ai_recommendation")
    private AiRecommendation aiRecommendation;

    @Column(name = "ai_attempt_count", nullable = false)
    private short aiAttemptCount;

    @Column(name = "ai_next_retry_at")
    private Instant aiNextRetryAt;

    @Column(name = "ai_last_error")
    private String aiLastError;

    @Column(name = "reviewed_by")
    private UUID reviewedBy;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected LoanApplication() {}

    public LoanApplication(UUID customerId, BigDecimal requestedAmount, int termMonths) {
        this.id = UUID.randomUUID();
        this.customerId = customerId;
        this.requestedAmount = requestedAmount;
        this.termMonths = termMonths;
        this.loanStatus = LoanStatus.PENDING;
        this.aiAttemptCount = 0;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public boolean isTerminal() {
        return loanStatus == LoanStatus.APPROVED || loanStatus == LoanStatus.REJECTED;
    }

    public boolean canBeDecidedByStaff() {
        return loanStatus == LoanStatus.PENDING || loanStatus == LoanStatus.AI_REVIEWED;
    }

    public void applyAiResult(short riskScore, AiRiskLevel riskLevel, String summary, AiRecommendation recommendation) {
        this.aiRiskScore = riskScore;
        this.aiRiskLevel = riskLevel;
        this.aiRiskSummary = summary;
        this.aiRecommendation = recommendation;
        this.loanStatus = LoanStatus.AI_REVIEWED;
        this.aiNextRetryAt = null;
        this.updatedAt = Instant.now();
    }

    public void recordAiFailure(String error, Instant nextRetryAt) {
        this.aiAttemptCount++;
        this.aiLastError = error;
        this.aiNextRetryAt = nextRetryAt;
        this.updatedAt = Instant.now();
    }

    public void recordFinalAiFailure(String error) {
        this.aiAttemptCount++;
        this.aiLastError = error;
        this.aiNextRetryAt = null;
        this.updatedAt = Instant.now();
    }

    public void approve(UUID staffUserId) {
        if (this.loanStatus == LoanStatus.PENDING) {
            this.aiNextRetryAt = null;
        }
        this.loanStatus = LoanStatus.APPROVED;
        this.reviewedBy = staffUserId;
        this.reviewedAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public void reject(UUID staffUserId) {
        if (this.loanStatus == LoanStatus.PENDING) {
            this.aiNextRetryAt = null;
        }
        this.loanStatus = LoanStatus.REJECTED;
        this.reviewedBy = staffUserId;
        this.reviewedAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getCustomerId() { return customerId; }
    public BigDecimal getRequestedAmount() { return requestedAmount; }
    public int getTermMonths() { return termMonths; }
    public LoanStatus getLoanStatus() { return loanStatus; }
    public Short getAiRiskScore() { return aiRiskScore; }
    public AiRiskLevel getAiRiskLevel() { return aiRiskLevel; }
    public String getAiRiskSummary() { return aiRiskSummary; }
    public AiRecommendation getAiRecommendation() { return aiRecommendation; }
    public short getAiAttemptCount() { return aiAttemptCount; }
    public Instant getAiNextRetryAt() { return aiNextRetryAt; }
    public String getAiLastError() { return aiLastError; }
    public UUID getReviewedBy() { return reviewedBy; }
    public Instant getReviewedAt() { return reviewedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
