package com.corebank.transfer.api;

import com.corebank.common.BusinessException;
import com.corebank.common.ErrorCode;
import com.corebank.transfer.application.TransferService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/transfers")
public class TransferController {

    private final TransferService transferService;

    public TransferController(TransferService transferService) {
        this.transferService = transferService;
    }

    @PostMapping
    public ResponseEntity<TransferResponse> transfer(
            @AuthenticationPrincipal UUID userId,
            @RequestHeader("Idempotency-Key") String idempotencyKeyStr,
            @Valid @RequestBody TransferRequest request) {

        UUID idempotencyKey;
        try {
            idempotencyKey = UUID.fromString(idempotencyKeyStr);
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.INVALID_IDEMPOTENCY_KEY);
        }

        return ResponseEntity.ok(transferService.executeTransfer(userId, idempotencyKey, request));
    }
}
