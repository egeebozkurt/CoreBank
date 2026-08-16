package com.corebank.customer.application;

import com.corebank.common.BusinessException;
import com.corebank.common.ErrorCode;
import com.corebank.customer.api.*;
import com.corebank.customer.domain.Customer;
import com.corebank.customer.domain.CustomerApprovedEvent;
import com.corebank.customer.domain.KycStatus;
import com.corebank.customer.infrastructure.CustomerRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final ApplicationEventPublisher eventPublisher;

    public CustomerService(CustomerRepository customerRepository, ApplicationEventPublisher eventPublisher) {
        this.customerRepository = customerRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public CreateCustomerResponse createCustomer(UUID userId, CreateCustomerRequest request) {
        if (customerRepository.existsByUserId(userId)) {
            throw new BusinessException(ErrorCode.IDENTITY_NUMBER_ALREADY_EXISTS);
        }
        if (customerRepository.existsByIdentityNumber(request.identityNumber())) {
            throw new BusinessException(ErrorCode.IDENTITY_NUMBER_ALREADY_EXISTS);
        }

        Customer customer = new Customer(
                userId,
                request.firstName(),
                request.lastName(),
                request.identityNumber(),
                request.phoneNumber(),
                request.monthlyIncome()
        );
        customerRepository.save(customer);

        return new CreateCustomerResponse(customer.getId(), customer.getKycStatus().name());
    }

    @Transactional(readOnly = true)
    public CustomerResponse getMyProfile(UUID userId) {
        Customer customer = customerRepository.findByUserId(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.CUSTOMER_NOT_FOUND));

        String maskedIdentity = maskIdentityNumber(customer.getIdentityNumber());

        return new CustomerResponse(
                customer.getId(),
                customer.getFirstName(),
                customer.getLastName(),
                maskedIdentity,
                customer.getPhoneNumber(),
                customer.getMonthlyIncome(),
                customer.getKycStatus().name(),
                customer.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> getPendingCustomers() {
        return customerRepository.findByKycStatus(KycStatus.PENDING_KYC).stream()
                .map(c -> new CustomerResponse(
                        c.getId(),
                        c.getFirstName(),
                        c.getLastName(),
                        c.getIdentityNumber(),
                        c.getPhoneNumber(),
                        c.getMonthlyIncome(),
                        c.getKycStatus().name(),
                        c.getCreatedAt()
                ))
                .toList();
    }

    @Transactional
    public KycDecisionResponse approveCustomer(UUID customerId, UUID staffUserId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new BusinessException(ErrorCode.CUSTOMER_NOT_FOUND));

        if (!customer.isPending()) {
            throw new BusinessException(ErrorCode.KYC_ALREADY_FINALIZED);
        }

        customer.approve(staffUserId);
        customerRepository.save(customer);

        eventPublisher.publishEvent(CustomerApprovedEvent.of(customer.getId()));

        return new KycDecisionResponse(customer.getId(), customer.getKycStatus().name());
    }

    @Transactional
    public KycDecisionResponse rejectCustomer(UUID customerId, UUID staffUserId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new BusinessException(ErrorCode.CUSTOMER_NOT_FOUND));

        if (!customer.isPending()) {
            throw new BusinessException(ErrorCode.KYC_ALREADY_FINALIZED);
        }

        customer.reject(staffUserId);
        customerRepository.save(customer);

        return new KycDecisionResponse(customer.getId(), customer.getKycStatus().name());
    }

    public Customer getCustomerByUserId(UUID userId) {
        return customerRepository.findByUserId(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.CUSTOMER_NOT_FOUND));
    }

    public Customer getCustomerById(UUID customerId) {
        return customerRepository.findById(customerId)
                .orElseThrow(() -> new BusinessException(ErrorCode.CUSTOMER_NOT_FOUND));
    }

    private String maskIdentityNumber(String identityNumber) {
        if (identityNumber == null || identityNumber.length() != 11) return identityNumber;
        return identityNumber.substring(0, 3) + "****" + identityNumber.substring(7);
    }
}
