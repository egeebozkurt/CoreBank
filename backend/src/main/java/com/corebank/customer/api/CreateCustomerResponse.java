package com.corebank.customer.api;

import java.util.UUID;

public record CreateCustomerResponse(
        UUID id,
        String kycStatus
) {}
