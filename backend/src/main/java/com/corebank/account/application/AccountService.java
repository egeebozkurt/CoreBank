package com.corebank.account.application;

import com.corebank.account.api.AccountResponse;
import com.corebank.account.domain.Account;
import com.corebank.account.infrastructure.AccountRepository;
import com.corebank.common.BusinessException;
import com.corebank.common.ErrorCode;
import com.corebank.customer.application.CustomerService;
import com.corebank.customer.domain.Customer;
import com.corebank.customer.domain.CustomerApprovedEvent;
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

    public AccountService(AccountRepository accountRepository, CustomerService customerService) {
        this.accountRepository = accountRepository;
        this.customerService = customerService;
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

    private String generateIban() {
        Random random = new Random();
        StringBuilder sb = new StringBuilder("TR");
        for (int i = 0; i < 24; i++) {
            sb.append(random.nextInt(10));
        }
        return sb.toString();
    }
}
