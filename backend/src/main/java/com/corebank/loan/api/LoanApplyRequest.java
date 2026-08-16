package com.corebank.loan.api;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record LoanApplyRequest(
        @NotNull @DecimalMin("0.01") BigDecimal requestedAmount,
        @NotNull @Min(1) Integer termMonths
) {}
