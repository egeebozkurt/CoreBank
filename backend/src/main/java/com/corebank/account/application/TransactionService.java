package com.corebank.account.application;

import com.corebank.account.api.TransactionResponse;
import com.corebank.account.domain.Transaction;
import com.corebank.account.domain.TransactionType;
import com.corebank.account.infrastructure.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;

    public TransactionService(TransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    public void recordDebit(UUID accountId, BigDecimal amount, BigDecimal balanceAfter,
                            String description, String referenceId) {
        transactionRepository.save(
                new Transaction(accountId, TransactionType.DEBIT, amount, balanceAfter, description, referenceId)
        );
    }

    public void recordCredit(UUID accountId, BigDecimal amount, BigDecimal balanceAfter,
                             String description, String referenceId) {
        transactionRepository.save(
                new Transaction(accountId, TransactionType.CREDIT, amount, balanceAfter, description, referenceId)
        );
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getAccountTransactions(UUID accountId, String typeFilter) {
        List<Transaction> transactions;
        if ("DEBIT".equalsIgnoreCase(typeFilter)) {
            transactions = transactionRepository.findByAccountIdAndTypeOrderByCreatedAtDesc(accountId, TransactionType.DEBIT);
        } else if ("CREDIT".equalsIgnoreCase(typeFilter)) {
            transactions = transactionRepository.findByAccountIdAndTypeOrderByCreatedAtDesc(accountId, TransactionType.CREDIT);
        } else {
            transactions = transactionRepository.findByAccountIdOrderByCreatedAtDesc(accountId);
        }
        return transactions.stream().map(this::toResponse).toList();
    }

    private TransactionResponse toResponse(Transaction t) {
        return new TransactionResponse(
                t.getId(), t.getType().name(), t.getAmount(),
                t.getBalanceAfter(), t.getDescription(), t.getCreatedAt()
        );
    }
}
