package com.corebank.transfer.domain;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record TransferCompletedEvent(
        UUID transferId,
        UUID senderUserId,
        UUID receiverUserId,
        BigDecimal amount,
        Instant timestamp
) {}
