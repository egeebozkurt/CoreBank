package com.corebank.transfer.application;

import com.corebank.account.application.AccountService;
import com.corebank.account.application.TransactionService;
import com.corebank.account.domain.Account;
import com.corebank.common.BusinessException;
import com.corebank.common.ErrorCode;
import com.corebank.customer.application.CustomerService;
import com.corebank.customer.domain.Customer;
import com.corebank.transfer.api.TransferRequest;
import com.corebank.transfer.api.TransferResponse;
import com.corebank.transfer.domain.Transfer;
import com.corebank.transfer.domain.TransferCompletedEvent;
import com.corebank.transfer.infrastructure.TransferRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class TransferService {

    private final TransferRepository transferRepository;
    private final AccountService accountService;
    private final TransactionService transactionService;
    private final CustomerService customerService;
    private final ApplicationEventPublisher eventPublisher;

    public TransferService(TransferRepository transferRepository, AccountService accountService,
                           TransactionService transactionService, CustomerService customerService,
                           ApplicationEventPublisher eventPublisher) {
        this.transferRepository = transferRepository;
        this.accountService = accountService;
        this.transactionService = transactionService;
        this.customerService = customerService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public TransferResponse executeTransfer(UUID userId, UUID idempotencyKey, TransferRequest request) {
        String fingerprint = computeFingerprint(request.receiverIban(), request.amount(), request.description());

        Optional<Transfer> existing = transferRepository.findByInitiatedByUserIdAndIdempotencyKey(userId, idempotencyKey);
        if (existing.isPresent()) {
            Transfer prev = existing.get();
            if (prev.getRequestFingerprint().equals(fingerprint)) {
                return toResponse(prev);
            }
            throw new BusinessException(ErrorCode.IDEMPOTENCY_KEY_REUSED);
        }

        Account senderAccount = accountService.getAccountById(request.senderAccountId());
        Customer senderCustomer = customerService.getCustomerByUserId(userId);
        if (!senderAccount.getCustomerId().equals(senderCustomer.getId())) {
            throw new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND);
        }

        Account receiverAccount = accountService.findByIban(request.receiverIban().trim().toUpperCase())
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));

        if (senderAccount.getId().equals(receiverAccount.getId())) {
            throw new BusinessException(ErrorCode.TRANSFER_SELF_TRANSFER_NOT_ALLOWED);
        }

        UUID firstId, secondId;
        if (senderAccount.getId().compareTo(receiverAccount.getId()) < 0) {
            firstId = senderAccount.getId();
            secondId = receiverAccount.getId();
        } else {
            firstId = receiverAccount.getId();
            secondId = senderAccount.getId();
        }

        Account firstLocked = accountService.findByIdForUpdate(firstId);
        Account secondLocked = accountService.findByIdForUpdate(secondId);

        Account sender = firstId.equals(senderAccount.getId()) ? firstLocked : secondLocked;
        Account receiver = firstId.equals(receiverAccount.getId()) ? firstLocked : secondLocked;

        if (!sender.hasSufficientBalance(request.amount())) {
            throw new BusinessException(ErrorCode.INSUFFICIENT_BALANCE);
        }

        Transfer transfer;
        try {
            transfer = new Transfer(
                    sender.getId(), receiver.getId(), request.receiverIban().trim().toUpperCase(),
                    request.amount(), request.description(), userId, idempotencyKey, fingerprint
            );
            transferRepository.save(transfer);
            transferRepository.flush();
        } catch (DataIntegrityViolationException e) {
            Transfer conflicting = transferRepository.findByInitiatedByUserIdAndIdempotencyKey(userId, idempotencyKey)
                    .orElseThrow(() -> e);
            if (conflicting.getRequestFingerprint().equals(fingerprint)) {
                return toResponse(conflicting);
            }
            throw new BusinessException(ErrorCode.IDEMPOTENCY_KEY_REUSED);
        }

        sender.debit(request.amount());
        receiver.credit(request.amount());
        accountService.save(sender);
        accountService.save(receiver);

        String desc = request.description() != null ? request.description() : "Transfer";
        transactionService.recordDebit(sender.getId(), request.amount(), sender.getBalance(),
                desc, transfer.getId().toString());
        transactionService.recordCredit(receiver.getId(), request.amount(), receiver.getBalance(),
                desc, transfer.getId().toString());

        Customer receiverCustomer = customerService.getCustomerById(receiver.getCustomerId());
        UUID receiverUserId = receiverCustomer.getUserId();

        eventPublisher.publishEvent(new TransferCompletedEvent(
                transfer.getId(), userId, receiverUserId, request.amount(), Instant.now()
        ));

        return toResponse(transfer);
    }

    static String computeFingerprint(String receiverIban, BigDecimal amount, String description) {
        String normalizedIban = receiverIban == null ? "" : receiverIban.replaceAll("\\s", "").toUpperCase();
        String normalizedAmount = amount.stripTrailingZeros().toPlainString();
        String normalizedDesc = description == null ? "" : description.trim();

        String canonical = normalizedIban + "|" + normalizedAmount + "|" + normalizedDesc;

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(canonical.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException(e);
        }
    }

    private TransferResponse toResponse(Transfer t) {
        return new TransferResponse(
                t.getId(), t.getSenderAccountId(), t.getReceiverIban(),
                t.getAmount(), t.getDescription(), t.getStatus().name(), t.getCreatedAt()
        );
    }
}
