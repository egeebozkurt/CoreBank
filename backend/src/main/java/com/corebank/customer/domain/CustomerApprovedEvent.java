package com.corebank.customer.domain;

import java.time.Instant;
import java.util.UUID;

public record CustomerApprovedEvent(
        UUID customerId,
        Instant timestamp
) {
    public static CustomerApprovedEvent of(UUID customerId) {
        return new CustomerApprovedEvent(customerId, Instant.now());
    }
}
