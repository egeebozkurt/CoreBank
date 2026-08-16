package com.corebank.common;

import java.time.Instant;

public record ErrorResponse(
        String code,
        String message,
        String timestamp
) {
    public static ErrorResponse of(ErrorCode errorCode) {
        return new ErrorResponse(errorCode.name(), errorCode.getMessage(), Instant.now().toString());
    }

    public static ErrorResponse of(String code, String message) {
        return new ErrorResponse(code, message, Instant.now().toString());
    }
}
