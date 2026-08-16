package com.corebank.account.application;

import com.corebank.account.api.AccountResponse;
import com.corebank.account.domain.Account;
import com.corebank.account.infrastructure.AccountRepository;
import com.corebank.common.BusinessException;
import com.corebank.common.ErrorCode;
import com.corebank.customer.application.CustomerService;
import com.corebank.customer.domain.Customer;
import com.corebank.customer.domain.CustomerApprovedEvent;
import com.corebank.loan.domain.LoanApprovedEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.event.TransactionPhase;

import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.UUID;

@Service
public class AccountService {

    private static final Logger log = LoggerFactory.getLogger(AccountService.class);
    private final AccountRepository accountRepository;
    private final CustomerService customerService;
    private final TransactionService transactionService;

    public AccountService(AccountRepository accountRepository, CustomerService customerService,
                          TransactionService transactionService) {
        this.accountRepository = accountRepository;
        this.customerService = customerService;
        this.transactionService = transactionService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onCustomerApproved(CustomerApprovedEvent event) {
        try {
            createAccountForCustomer(event.customerId());
        } catch (DataIntegrityViolationException e) {
            log.info("Account already exists for customer {}", event.customerId());
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onLoanApproved(LoanApprovedEvent event) {
        List<Account> accounts = accountRepository.findByCustomerId(event.customerId());
        if (accounts.isEmpty()) {
            log.warn("No account found for customer {} during loan disbursement", event.customerId());
            return;
        }
        Account account = accounts.get(0);
        account.credit(event.amount());
        accountRepository.save(account);

        transactionService.recordCredit(account.getId(), event.amount(), account.getBalance(),
                "Kredi onayı", event.loanId().toString());
        log.info("Loan {} disbursed {} TRY to account {}", event.loanId(), event.amount(), account.getId());
    }

    @Transactional
    public void createAccountForCustomer(UUID customerId) {
        String iban = generateIban();
        Account account = new Account(customerId, iban);
        accountRepository.save(account);
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> getMyAccounts(UUID userId) {
        Customer customer = customerService.getCustomerByUserId(userId);
        return accountRepository.findByCustomerId(customer.getId()).stream()
                .map(a -> new AccountResponse(a.getId(), a.getIban(), a.getBalance(), a.getCurrency(), a.isActive()))
                .toList();
    }

    public Account getAccountById(UUID accountId) {
        return accountRepository.findById(accountId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
    }

    public Optional<Account> findByIban(String iban) {
        return accountRepository.findByIban(iban);
    }

    public Account findByIdForUpdate(UUID accountId) {
        return accountRepository.findByIdForUpdate(accountId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
    }

    public void save(Account account) {
        accountRepository.save(account);
    }

    String generateIban() {
        Random random = new Random();
        String bankCode = "00061";
        String reserve = "0";
        StringBuilder accountNumber = new StringBuilder();
        for (int i = 0; i < 16; i++) {
            accountNumber.append(random.nextInt(10));
        }
        String bban = bankCode + reserve + accountNumber;
        // T=29, R=27 → append "292700" for TR00
        String numeric = bban + "292700";
        int remainder = 0;
        for (char c : numeric.toCharArray()) {
            remainder = (remainder * 10 + (c - '0')) % 97;
        }
        int checkDigits = 98 - remainder;
        return String.format("TR%02d%s", checkDigits, bban);
    }
}
