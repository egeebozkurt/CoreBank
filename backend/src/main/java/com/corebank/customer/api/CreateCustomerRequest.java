package com.corebank.customer.api;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreateCustomerRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        @NotBlank @Size(min = 11, max = 11) String identityNumber,
        String phoneNumber,
        @NotNull @DecimalMin("0.00") BigDecimal monthlyIncome
) {}
