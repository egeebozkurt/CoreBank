package com.corebank.loan.api;

import com.corebank.loan.application.LoanService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/loans")
public class LoanController {

    private final LoanService loanService;

    public LoanController(LoanService loanService) {
        this.loanService = loanService;
    }

    @PostMapping("/apply")
    public ResponseEntity<LoanApplyResponse> apply(
            @AuthenticationPrincipal UUID userId,
            @Valid @RequestBody LoanApplyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(loanService.apply(userId, request));
    }

    @GetMapping("/my-loans")
    public ResponseEntity<List<LoanResponse>> getMyLoans(@AuthenticationPrincipal UUID userId) {
        return ResponseEntity.ok(loanService.getMyLoans(userId));
    }

    @GetMapping("/review-queue")
    public ResponseEntity<List<LoanReviewQueueResponse>> getReviewQueue() {
        return ResponseEntity.ok(loanService.getReviewQueue());
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<LoanDecisionResponse> approve(
            @PathVariable UUID id,
            @AuthenticationPrincipal UUID staffUserId) {
        return ResponseEntity.ok(loanService.approveLoan(id, staffUserId));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<LoanDecisionResponse> reject(
            @PathVariable UUID id,
            @AuthenticationPrincipal UUID staffUserId) {
        return ResponseEntity.ok(loanService.rejectLoan(id, staffUserId));
    }
}
