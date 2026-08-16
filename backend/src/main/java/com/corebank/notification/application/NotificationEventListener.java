package com.corebank.notification.application;

import com.corebank.customer.application.CustomerService;
import com.corebank.customer.domain.Customer;
import com.corebank.loan.domain.LoanApprovedEvent;
import com.corebank.loan.domain.LoanRejectedEvent;
import com.corebank.notification.domain.Notification;
import com.corebank.notification.infrastructure.NotificationRepository;
import com.corebank.transfer.domain.TransferCompletedEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
public class NotificationEventListener {

    private static final Logger log = LoggerFactory.getLogger(NotificationEventListener.class);
    private final NotificationRepository notificationRepository;
    private final CustomerService customerService;

    public NotificationEventListener(NotificationRepository notificationRepository, CustomerService customerService) {
        this.notificationRepository = notificationRepository;
        this.customerService = customerService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onTransferCompleted(TransferCompletedEvent event) {
        notificationRepository.save(new Notification(
                event.senderUserId(),
                String.format("%.2f TRY tutarında transfer başarıyla gerçekleştirildi.", event.amount())
        ));
        notificationRepository.save(new Notification(
                event.receiverUserId(),
                String.format("%.2f TRY tutarında transfer alındı.", event.amount())
        ));
        log.info("Transfer notification created for transfer {}", event.transferId());
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onLoanApproved(LoanApprovedEvent event) {
        Customer customer = customerService.getCustomerById(event.customerId());
        notificationRepository.save(new Notification(
                customer.getUserId(),
                "Kredi başvurunuz onaylandı."
        ));
        log.info("Loan approved notification created for loan {}", event.loanId());
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onLoanRejected(LoanRejectedEvent event) {
        Customer customer = customerService.getCustomerById(event.customerId());
        notificationRepository.save(new Notification(
                customer.getUserId(),
                "Kredi başvurunuz reddedildi."
        ));
        log.info("Loan rejected notification created for loan {}", event.loanId());
    }
}
