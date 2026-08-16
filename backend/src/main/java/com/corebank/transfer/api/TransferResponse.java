package com.corebank.transfer.api;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record TransferResponse(
        UUID id,
        UUID senderAccountId,
        String receiverIban,
        BigDecimal amount,
        String description,
        String status,
        Instant createdAt
) {}
