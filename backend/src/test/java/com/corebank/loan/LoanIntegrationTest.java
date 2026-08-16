package com.corebank.loan;

import com.corebank.BaseIntegrationTest;
import com.corebank.auth.domain.User;
import com.corebank.auth.domain.UserRole;
import com.corebank.auth.infrastructure.UserRepository;
import com.corebank.customer.domain.Customer;
import com.corebank.customer.infrastructure.CustomerRepository;
import com.corebank.loan.domain.LoanApplication;
import com.corebank.loan.domain.LoanStatus;
import com.corebank.loan.infrastructure.LoanApplicationRepository;
import com.corebank.notification.infrastructure.NotificationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class LoanIntegrationTest extends BaseIntegrationTest {

    @Autowired private UserRepository userRepository;
    @Autowired private CustomerRepository customerRepository;
    @Autowired private LoanApplicationRepository loanRepository;
    @Autowired private NotificationRepository notificationRepository;

    private User customerUser;
    private User staffUser;
    private Customer customer;

    @BeforeEach
    void setUp() {
        notificationRepository.deleteAll();
        loanRepository.deleteAll();
        customerRepository.deleteAll();
        userRepository.deleteAll();

        customerUser = userRepository.save(new User("customer@test.com", "$2a$10$dummy", UserRole.CUSTOMER));
        staffUser = userRepository.save(new User("staff@test.com", "$2a$10$dummy", UserRole.STAFF));

        customer = new Customer(customerUser.getId(), "Test", "Customer", "11111111111", null, new BigDecimal("50000"));
        customer.approve(staffUser.getId());
        customerRepository.save(customer);
    }

    @Test
    void test6_terminalStateApproveReturns409() throws Exception {
        LoanApplication loan = new LoanApplication(customer.getId(), new BigDecimal("10000"), 12);
        loan.approve(staffUser.getId());
        loanRepository.save(loan);

        mockMvc.perform(post("/api/v1/loans/{id}/approve", loan.getId())
                        .header("Authorization", "Bearer " + staffToken(staffUser.getId())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LOAN_ALREADY_FINALIZED"));

        mockMvc.perform(post("/api/v1/loans/{id}/reject", loan.getId())
                        .header("Authorization", "Bearer " + staffToken(staffUser.getId())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LOAN_ALREADY_FINALIZED"));
    }

    @Test
    void test7_pendingLoanApprove_setsAiNextRetryNull() throws Exception {
        LoanApplication loan = new LoanApplication(customer.getId(), new BigDecimal("10000"), 12);
        loanRepository.save(loan);

        mockMvc.perform(post("/api/v1/loans/{id}/approve", loan.getId())
                        .header("Authorization", "Bearer " + staffToken(staffUser.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.loanStatus").value("APPROVED"));

        LoanApplication updated = loanRepository.findById(loan.getId()).orElseThrow();
        assertThat(updated.getAiNextRetryAt()).isNull();
        assertThat(updated.getLoanStatus()).isEqualTo(LoanStatus.APPROVED);
    }

    @Test
    void test8_concurrentApproveReject_onlyOneChangesState() throws Exception {
        LoanApplication loan = new LoanApplication(customer.getId(), new BigDecimal("10000"), 12);
        loanRepository.save(loan);

        ExecutorService executor = Executors.newFixedThreadPool(2);

        Future<Integer> approveResult = executor.submit(() ->
                mockMvc.perform(post("/api/v1/loans/{id}/approve", loan.getId())
                        .header("Authorization", "Bearer " + staffToken(staffUser.getId())))
                        .andReturn().getResponse().getStatus());

        Future<Integer> rejectResult = executor.submit(() ->
                mockMvc.perform(post("/api/v1/loans/{id}/reject", loan.getId())
                        .header("Authorization", "Bearer " + staffToken(staffUser.getId())))
                        .andReturn().getResponse().getStatus());

        executor.shutdown();
        executor.awaitTermination(30, TimeUnit.SECONDS);

        List<Integer> statuses = List.of(approveResult.get(), rejectResult.get());
        long successCount = statuses.stream().filter(s -> s == 200).count();
        long conflictCount = statuses.stream().filter(s -> s == 409).count();

        assertThat(successCount).isEqualTo(1);
        assertThat(conflictCount).isEqualTo(1);
    }

    @Test
    void test9_concurrentDuplicateLoanApplication_onlyOneCreated() throws Exception {
        String token = customerToken(customerUser.getId());
        String body = """
            {"requestedAmount":10000,"termMonths":12}
            """;

        ExecutorService executor = Executors.newFixedThreadPool(2);
        List<Future<Integer>> futures = new ArrayList<>();

        for (int i = 0; i < 2; i++) {
            futures.add(executor.submit(() ->
                    mockMvc.perform(post("/api/v1/loans/apply")
                            .header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON).content(body))
                            .andReturn().getResponse().getStatus()));
        }

        executor.shutdown();
        executor.awaitTermination(30, TimeUnit.SECONDS);

        List<Integer> statuses = futures.stream().map(f -> { try { return f.get(); } catch (Exception e) { return 500; } }).toList();
        long created = statuses.stream().filter(s -> s == 201).count();

        assertThat(created).isLessThanOrEqualTo(1);
    }
}
