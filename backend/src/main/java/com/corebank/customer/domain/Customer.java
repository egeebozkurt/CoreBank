package com.corebank.customer.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "customers")
public class Customer {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "first_name", nullable = false)
    private String firstName;

    @Column(name = "last_name", nullable = false)
    private String lastName;

    @Column(name = "identity_number", nullable = false, unique = true, length = 11)
    private String identityNumber;

    @Column(name = "phone_number")
    private String phoneNumber;

    @Column(name = "monthly_income", nullable = false, precision = 15, scale = 2)
    private BigDecimal monthlyIncome;

    @Enumerated(EnumType.STRING)
    @Column(name = "kyc_status", nullable = false)
    private KycStatus kycStatus;

    @Column(name = "kyc_reviewed_by")
    private UUID kycReviewedBy;

    @Column(name = "kyc_reviewed_at")
    private Instant kycReviewedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Customer() {}

    public Customer(UUID userId, String firstName, String lastName, String identityNumber,
                    String phoneNumber, BigDecimal monthlyIncome) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.identityNumber = identityNumber;
        this.phoneNumber = phoneNumber;
        this.monthlyIncome = monthlyIncome;
        this.kycStatus = KycStatus.PENDING_KYC;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public void approve(UUID reviewerUserId) {
        this.kycStatus = KycStatus.APPROVED;
        this.kycReviewedBy = reviewerUserId;
        this.kycReviewedAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public void reject(UUID reviewerUserId) {
        this.kycStatus = KycStatus.REJECTED;
        this.kycReviewedBy = reviewerUserId;
        this.kycReviewedAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public boolean isPending() {
        return this.kycStatus == KycStatus.PENDING_KYC;
    }

    public boolean isApproved() {
        return this.kycStatus == KycStatus.APPROVED;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getFirstName() { return firstName; }
    public String getLastName() { return lastName; }
    public String getIdentityNumber() { return identityNumber; }
    public String getPhoneNumber() { return phoneNumber; }
    public BigDecimal getMonthlyIncome() { return monthlyIncome; }
    public KycStatus getKycStatus() { return kycStatus; }
    public UUID getKycReviewedBy() { return kycReviewedBy; }
    public Instant getKycReviewedAt() { return kycReviewedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
