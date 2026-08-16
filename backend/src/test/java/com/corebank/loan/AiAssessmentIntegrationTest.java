package com.corebank.loan;

import com.corebank.BaseIntegrationTest;
import com.corebank.auth.domain.User;
import com.corebank.auth.domain.UserRole;
import com.corebank.auth.infrastructure.UserRepository;
import com.corebank.customer.domain.Customer;
import com.corebank.customer.infrastructure.CustomerRepository;
import com.corebank.loan.application.LoanService;
import com.corebank.loan.domain.AiRecommendation;
import com.corebank.loan.domain.AiRiskLevel;
import com.corebank.loan.domain.LoanApplication;
import com.corebank.loan.domain.LoanStatus;
import com.corebank.loan.infrastructure.AiAssessmentClient;
import com.corebank.loan.infrastructure.AiAssessmentResult;
import com.corebank.loan.infrastructure.LoanApplicationRepository;
import com.corebank.notification.infrastructure.NotificationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.test.annotation.DirtiesContext;

import java.math.BigDecimal;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class AiAssessmentIntegrationTest extends BaseIntegrationTest {

    @TestConfiguration
    static class TestConfig {
        static final AtomicInteger callCount = new AtomicInteger(0);
        static volatile boolean shouldFail = false;
        static volatile boolean shouldReturnInvalid = false;
        static volatile int failUntilAttempt = 0;

        @Bean
        @Primary
        AiAssessmentClient testAiClient() {
            return loan -> {
                int attempt = callCount.incrementAndGet();
                if (shouldReturnInvalid) {
                    return new AiAssessmentResult((short) 0, null, "", null);
                }
                if (shouldFail || (failUntilAttempt > 0 && attempt <= failUntilAttempt)) {
                    throw new RuntimeException("AI service unavailable");
                }
                return new AiAssessmentResult(
                        (short) 50, AiRiskLevel.MEDIUM,
                        "Test assessment", AiRecommendation.MANUAL_REVIEW
                );
            };
        }

        static void reset() {
            callCount.set(0);
            shouldFail = false;
            shouldReturnInvalid = false;
            failUntilAttempt = 0;
        }
    }

    @Autowired private UserRepository userRepository;
    @Autowired private CustomerRepository customerRepository;
    @Autowired private LoanApplicationRepository loanRepository;
    @Autowired private LoanService loanService;
    @Autowired private NotificationRepository notificationRepository;

    private Customer customer;
    private User staffUser;

    @BeforeEach
    void setUp() {
        TestConfig.reset();
        notificationRepository.deleteAll();
        loanRepository.deleteAll();
        customerRepository.deleteAll();
        userRepository.deleteAll();

        User customerUser = userRepository.save(new User("customer@test.com", "$2a$10$dummy", UserRole.CUSTOMER));
        staffUser = userRepository.save(new User("staff@test.com", "$2a$10$dummy", UserRole.STAFF));

        customer = new Customer(customerUser.getId(), "Test", "Customer", "11111111111", null, new BigDecimal("50000"));
        customer.approve(staffUser.getId());
        customerRepository.save(customer);
    }

    @Test
    void test10_invalidAiOutput_loanStaysPending() {
        TestConfig.shouldReturnInvalid = true;

        LoanApplication loan = new LoanApplication(customer.getId(), new BigDecimal("10000"), 12);
        loanRepository.save(loan);
        loanService.triggerAiAssessment(loan);

        LoanApplication updated = loanRepository.findById(loan.getId()).orElseThrow();
        assertThat(updated.getLoanStatus()).isEqualTo(LoanStatus.PENDING);
        assertThat(updated.getAiRiskScore()).isNull();
    }

    @Test
    void test11_firstTwoFailThirdSucceeds_correctRetryAndFinalAssessment() {
        TestConfig.failUntilAttempt = 2;

        LoanApplication loan = new LoanApplication(customer.getId(), new BigDecimal("10000"), 12);
        loanRepository.save(loan);

        loanService.triggerAiAssessment(loan);
        LoanApplication afterFirst = loanRepository.findById(loan.getId()).orElseThrow();
        assertThat(afterFirst.getAiAttemptCount()).isEqualTo((short) 1);
        assertThat(afterFirst.getAiNextRetryAt()).isNotNull();

        loanService.triggerAiAssessment(afterFirst);
        LoanApplication afterSecond = loanRepository.findById(loan.getId()).orElseThrow();
        assertThat(afterSecond.getAiAttemptCount()).isEqualTo((short) 2);

        loanService.triggerAiAssessment(afterSecond);
        LoanApplication afterThird = loanRepository.findById(loan.getId()).orElseThrow();
        assertThat(afterThird.getLoanStatus()).isEqualTo(LoanStatus.AI_REVIEWED);
        assertThat(afterThird.getAiRiskScore()).isEqualTo((short) 50);
    }

    @Test
    void test12_threeFailures_loanStaysPending() {
        TestConfig.shouldFail = true;

        LoanApplication loan = new LoanApplication(customer.getId(), new BigDecimal("10000"), 12);
        loanRepository.save(loan);

        for (int i = 0; i < 3; i++) {
            LoanApplication current = loanRepository.findById(loan.getId()).orElseThrow();
            loanService.triggerAiAssessment(current);
        }

        LoanApplication finalLoan = loanRepository.findById(loan.getId()).orElseThrow();
        assertThat(finalLoan.getLoanStatus()).isEqualTo(LoanStatus.PENDING);
        assertThat(finalLoan.getAiAttemptCount()).isEqualTo((short) 3);
        assertThat(finalLoan.getAiNextRetryAt()).isNull();
    }

    @Test
    void test13_lateAiResponse_terminalState_noChange() {
        LoanApplication loan = new LoanApplication(customer.getId(), new BigDecimal("10000"), 12);
        loan.approve(staffUser.getId());
        loanRepository.save(loan);

        loanService.triggerAiAssessment(loan);

        LoanApplication afterAi = loanRepository.findById(loan.getId()).orElseThrow();
        assertThat(afterAi.getLoanStatus()).isEqualTo(LoanStatus.APPROVED);
        assertThat(afterAi.getAiRiskScore()).isNull();
    }
}
