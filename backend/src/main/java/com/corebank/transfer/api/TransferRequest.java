package com.corebank.transfer.api;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

public record TransferRequest(
        @NotNull UUID senderAccountId,
        @NotBlank String receiverIban,
        @NotNull @DecimalMin("0.01") BigDecimal amount,
        String description
) {}
