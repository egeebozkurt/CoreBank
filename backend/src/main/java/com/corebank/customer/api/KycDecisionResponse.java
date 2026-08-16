package com.corebank.customer.api;

import java.util.UUID;

public record KycDecisionResponse(
        UUID id,
        String kycStatus
) {}
