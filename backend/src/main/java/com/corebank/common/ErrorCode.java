package com.corebank.common;

import org.springframework.http.HttpStatus;

public enum ErrorCode {
    INSUFFICIENT_BALANCE(HttpStatus.BAD_REQUEST, "Yetersiz bakiye."),
    IDEMPOTENCY_KEY_REUSED(HttpStatus.CONFLICT, "Bu idempotency key farklı bir işlem için kullanılmış."),
    INVALID_IDEMPOTENCY_KEY(HttpStatus.BAD_REQUEST, "Geçersiz idempotency key formatı."),
    ACTIVE_LOAN_APPLICATION_EXISTS(HttpStatus.CONFLICT, "Zaten aktif bir kredi başvurunuz bulunmaktadır."),
    ACTIVE_ACCOUNT_ALREADY_EXISTS(HttpStatus.CONFLICT, "Zaten aktif bir hesabınız bulunmaktadır."),
    KYC_NOT_PENDING(HttpStatus.BAD_REQUEST, "KYC durumu beklemede değil."),
    KYC_ALREADY_FINALIZED(HttpStatus.CONFLICT, "KYC durumu zaten kesinleşmiş."),
    LOAN_ALREADY_FINALIZED(HttpStatus.CONFLICT, "Kredi başvurusu zaten kesinleşmiş."),
    TRANSFER_SELF_TRANSFER_NOT_ALLOWED(HttpStatus.BAD_REQUEST, "Kendi hesabınıza transfer yapamazsınız."),
    ACCOUNT_NOT_FOUND(HttpStatus.NOT_FOUND, "Hesap bulunamadı."),
    CUSTOMER_NOT_FOUND(HttpStatus.NOT_FOUND, "Müşteri bulunamadı."),
    LOAN_NOT_FOUND(HttpStatus.NOT_FOUND, "Kredi başvurusu bulunamadı."),
    EMAIL_ALREADY_EXISTS(HttpStatus.CONFLICT, "Bu e-posta adresi zaten kayıtlı."),
    IDENTITY_NUMBER_ALREADY_EXISTS(HttpStatus.CONFLICT, "Bu kimlik numarası zaten kayıtlı."),
    KYC_NOT_APPROVED(HttpStatus.BAD_REQUEST, "KYC onayınız bulunmamaktadır.");

    private final HttpStatus httpStatus;
    private final String message;

    ErrorCode(HttpStatus httpStatus, String message) {
        this.httpStatus = httpStatus;
        this.message = message;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }

    public String getMessage() {
        return message;
    }
}
