package com.corebank.account.api;

import com.corebank.account.application.AccountService;
import com.corebank.account.application.TransactionService;
import com.corebank.account.domain.Account;
import com.corebank.common.BusinessException;
import com.corebank.common.ErrorCode;
import com.corebank.customer.application.CustomerService;
import com.corebank.customer.domain.Customer;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/accounts")
public class AccountController {

    private final AccountService accountService;
    private final TransactionService transactionService;
    private final CustomerService customerService;

    public AccountController(AccountService accountService, TransactionService transactionService,
                             CustomerService customerService) {
        this.accountService = accountService;
        this.transactionService = transactionService;
        this.customerService = customerService;
    }

    @GetMapping("/my-accounts")
    public ResponseEntity<List<AccountResponse>> getMyAccounts(@AuthenticationPrincipal UUID userId) {
        return ResponseEntity.ok(accountService.getMyAccounts(userId));
    }

    @GetMapping("/{accountId}/transactions")
    public ResponseEntity<List<TransactionResponse>> getTransactions(
            @PathVariable UUID accountId,
            @AuthenticationPrincipal UUID userId,
            @RequestParam(required = false) String type,
            Authentication authentication
    ) {
        boolean isStaff = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_STAFF"));

        if (!isStaff) {
            Account account = accountService.getAccountById(accountId);
            Customer customer = customerService.getCustomerByUserId(userId);
            if (!account.getCustomerId().equals(customer.getId())) {
                throw new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND);
            }
        }

        return ResponseEntity.ok(transactionService.getAccountTransactions(accountId, type));
    }
}
