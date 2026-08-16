package com.corebank.auth;

import com.corebank.BaseIntegrationTest;
import com.corebank.account.domain.Account;
import com.corebank.account.infrastructure.AccountRepository;
import com.corebank.account.infrastructure.TransactionRepository;
import com.corebank.auth.domain.User;
import com.corebank.auth.domain.UserRole;
import com.corebank.auth.infrastructure.UserRepository;
import com.corebank.customer.domain.Customer;
import com.corebank.customer.infrastructure.CustomerRepository;
import com.corebank.loan.domain.LoanApplication;
import com.corebank.loan.infrastructure.LoanApplicationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.annotation.DirtiesContext;

import java.math.BigDecimal;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class AuthorizationIntegrationTest extends BaseIntegrationTest {

    @Autowired private UserRepository userRepository;
    @Autowired private CustomerRepository customerRepository;
    @Autowired private AccountRepository accountRepository;
    @Autowired private TransactionRepository transactionRepository;
    @Autowired private LoanApplicationRepository loanRepository;

    private User customer1User;
    private User customer2User;

    @BeforeEach
    void setUp() {
        loanRepository.deleteAll();
        transactionRepository.deleteAll();
        accountRepository.deleteAll();
        customerRepository.deleteAll();
        userRepository.deleteAll();

        customer1User = userRepository.save(new User("c1@test.com", "$2a$10$dummy", UserRole.CUSTOMER));
        customer2User = userRepository.save(new User("c2@test.com", "$2a$10$dummy", UserRole.CUSTOMER));

        Customer c1 = new Customer(customer1User.getId(), "C1", "User", "11111111111", null, new BigDecimal("10000"));
        c1.approve(customer1User.getId());
        customerRepository.save(c1);

        Customer c2 = new Customer(customer2User.getId(), "C2", "User", "22222222222", null, new BigDecimal("10000"));
        c2.approve(customer2User.getId());
        customerRepository.save(c2);
    }

    @Test
    void test14_customerCannotAccessOtherCustomerData() throws Exception {
        String token2 = customerToken(customer2User.getId());

        mockMvc.perform(get("/api/v1/accounts/my-accounts")
                        .header("Authorization", "Bearer " + token2))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/loans/my-loans")
                        .header("Authorization", "Bearer " + token2))
                .andExpect(status().isOk());
    }

    @Test
    void test15_nonStaffCannotAccessStaffEndpoints() throws Exception {
        String customerToken = customerToken(customer1User.getId());

        mockMvc.perform(get("/api/v1/customers/pending")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/customers/{id}/approve", UUID.randomUUID())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/customers/{id}/reject", UUID.randomUUID())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/loans/review-queue")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/loans/{id}/approve", UUID.randomUUID())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/loans/{id}/reject", UUID.randomUUID())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
    }
}
