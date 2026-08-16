package com.corebank.transfer.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Entity
@Table(name = "transfers")
public class Transfer {

    @Id
    private UUID id;

    @Column(name = "sender_account_id", nullable = false)
    private UUID senderAccountId;

    @Column(name = "receiver_account_id", nullable = false)
    private UUID receiverAccountId;

    @Column(name = "receiver_iban", nullable = false)
    private String receiverIban;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TransferStatus status;

    @Column(name = "initiated_by_user_id", nullable = false)
    private UUID initiatedByUserId;

    @Column(name = "idempotency_key", nullable = false)
    private UUID idempotencyKey;

    @Column(name = "request_fingerprint", nullable = false, length = 64)
    private String requestFingerprint;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Transfer() {}

    public Transfer(UUID senderAccountId, UUID receiverAccountId, String receiverIban,
                    BigDecimal amount, String description, UUID initiatedByUserId,
                    UUID idempotencyKey, String requestFingerprint) {
        this.id = UUID.randomUUID();
        this.senderAccountId = senderAccountId;
        this.receiverAccountId = receiverAccountId;
        this.receiverIban = receiverIban;
        this.amount = amount;
        this.description = description;
        this.status = TransferStatus.COMPLETED;
        this.initiatedByUserId = initiatedByUserId;
        this.idempotencyKey = idempotencyKey;
        this.requestFingerprint = requestFingerprint;
        this.createdAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
    }

    public UUID getId() { return id; }
    public UUID getSenderAccountId() { return senderAccountId; }
    public UUID getReceiverAccountId() { return receiverAccountId; }
    public String getReceiverIban() { return receiverIban; }
    public BigDecimal getAmount() { return amount; }
    public String getDescription() { return description; }
    public TransferStatus getStatus() { return status; }
    public UUID getInitiatedByUserId() { return initiatedByUserId; }
    public UUID getIdempotencyKey() { return idempotencyKey; }
    public String getRequestFingerprint() { return requestFingerprint; }
    public Instant getCreatedAt() { return createdAt; }
}
