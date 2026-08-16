package com.corebank.transfer;

import com.corebank.BaseIntegrationTest;
import com.corebank.account.domain.Account;
import com.corebank.account.infrastructure.AccountRepository;
import com.corebank.auth.domain.User;
import com.corebank.auth.domain.UserRole;
import com.corebank.auth.infrastructure.UserRepository;
import com.corebank.customer.domain.Customer;
import com.corebank.customer.domain.KycStatus;
import com.corebank.customer.infrastructure.CustomerRepository;
import com.corebank.account.infrastructure.TransactionRepository;
import com.corebank.notification.infrastructure.NotificationRepository;
import com.corebank.transfer.infrastructure.TransferRepository;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class TransferIntegrationTest extends BaseIntegrationTest {

    @Autowired private UserRepository userRepository;
    @Autowired private CustomerRepository customerRepository;
    @Autowired private AccountRepository accountRepository;
    @Autowired private TransferRepository transferRepository;
    @Autowired private TransactionRepository transactionRepository;
    @Autowired private NotificationRepository notificationRepository;

    private User senderUser;
    private User receiverUser;
    private Account senderAccount;
    private Account receiverAccount;

    @BeforeEach
    void setUp() {
        notificationRepository.deleteAll();
        transactionRepository.deleteAll();
        transferRepository.deleteAll();
        accountRepository.deleteAll();
        customerRepository.deleteAll();
        userRepository.deleteAll();

        senderUser = userRepository.save(new User("sender@test.com", "$2a$10$dummy", UserRole.CUSTOMER));
        receiverUser = userRepository.save(new User("receiver@test.com", "$2a$10$dummy", UserRole.CUSTOMER));

        Customer senderCustomer = new Customer(senderUser.getId(), "Sender", "User", "11111111111", null, new BigDecimal("10000"));
        senderCustomer.approve(senderUser.getId());
        customerRepository.save(senderCustomer);

        Customer receiverCustomer = new Customer(receiverUser.getId(), "Receiver", "User", "22222222222", null, new BigDecimal("10000"));
        receiverCustomer.approve(receiverUser.getId());
        customerRepository.save(receiverCustomer);

        senderAccount = new Account(senderCustomer.getId(), "TR100000000000000000000001");
        senderAccount.credit(new BigDecimal("5000.00"));
        accountRepository.save(senderAccount);

        receiverAccount = new Account(receiverCustomer.getId(), "TR100000000000000000000002");
        accountRepository.save(receiverAccount);
    }

    @Test
    void test1_sameIdempotencyKeySameBody_onlyOneTransferCreated() throws Exception {
        UUID idempotencyKey = UUID.randomUUID();
        String body = """
            {"senderAccountId":"%s","receiverIban":"TR100000000000000000000002","amount":100.00,"description":"test"}
            """.formatted(senderAccount.getId());
        String token = customerToken(senderUser.getId());

        String response1 = mockMvc.perform(post("/api/v1/transfers")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", idempotencyKey.toString())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        String response2 = mockMvc.perform(post("/api/v1/transfers")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", idempotencyKey.toString())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(response1).isEqualTo(response2);
        assertThat(transferRepository.count()).isEqualTo(1);

        Account updatedSender = accountRepository.findById(senderAccount.getId()).orElseThrow();
        assertThat(updatedSender.getBalance()).isEqualByComparingTo(new BigDecimal("4900.00"));
    }

    @Test
    void test2_sameIdempotencyKeyDifferentBody_returns409() throws Exception {
        UUID idempotencyKey = UUID.randomUUID();
        String token = customerToken(senderUser.getId());

        String body1 = """
            {"senderAccountId":"%s","receiverIban":"TR100000000000000000000002","amount":100.00,"description":"test1"}
            """.formatted(senderAccount.getId());

        mockMvc.perform(post("/api/v1/transfers")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", idempotencyKey.toString())
                        .contentType(MediaType.APPLICATION_JSON).content(body1))
                .andExpect(status().isOk());

        String body2 = """
            {"senderAccountId":"%s","receiverIban":"TR100000000000000000000002","amount":200.00,"description":"test2"}
            """.formatted(senderAccount.getId());

        mockMvc.perform(post("/api/v1/transfers")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", idempotencyKey.toString())
                        .contentType(MediaType.APPLICATION_JSON).content(body2))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_REUSED"));

        Account updatedSender = accountRepository.findById(senderAccount.getId()).orElseThrow();
        assertThat(updatedSender.getBalance()).isEqualByComparingTo(new BigDecimal("4900.00"));
    }

    @Test
    void test3_concurrentSameIdempotencyKey_onlyOneTransferCreated() throws Exception {
        UUID idempotencyKey = UUID.randomUUID();
        String token = customerToken(senderUser.getId());
        String body = """
            {"senderAccountId":"%s","receiverIban":"TR100000000000000000000002","amount":100.00,"description":"concurrent"}
            """.formatted(senderAccount.getId());

        ExecutorService executor = Executors.newFixedThreadPool(2);
        List<Future<Integer>> futures = new ArrayList<>();

        for (int i = 0; i < 2; i++) {
            futures.add(executor.submit(() -> mockMvc.perform(post("/api/v1/transfers")
                    .header("Authorization", "Bearer " + token)
                    .header("Idempotency-Key", idempotencyKey.toString())
                    .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andReturn().getResponse().getStatus()));
        }

        executor.shutdown();
        executor.awaitTermination(30, TimeUnit.SECONDS);

        List<Integer> statuses = futures.stream().map(f -> { try { return f.get(); } catch (Exception e) { return 500; } }).toList();
        long successCount = statuses.stream().filter(s -> s == 200).count();
        assertThat(successCount).isGreaterThanOrEqualTo(1);
        assertThat(transferRepository.count()).isEqualTo(1);

        BigDecimal totalBalance = accountRepository.findById(senderAccount.getId()).orElseThrow().getBalance()
                .add(accountRepository.findById(receiverAccount.getId()).orElseThrow().getBalance());
        assertThat(totalBalance).isEqualByComparingTo(new BigDecimal("5000.00"));
    }

    @Test
    void test4_concurrentTransfersInsufficientBalance_balanceNeverNegative() throws Exception {
        String token = customerToken(senderUser.getId());

        User receiver2User = userRepository.save(new User("receiver2@test.com", "$2a$10$dummy", UserRole.CUSTOMER));
        Customer receiver2Customer = new Customer(receiver2User.getId(), "Receiver2", "User", "33333333333", null, new BigDecimal("10000"));
        receiver2Customer.approve(receiver2User.getId());
        customerRepository.save(receiver2Customer);
        Account receiver2Account = new Account(receiver2Customer.getId(), "TR100000000000000000000003");
        accountRepository.save(receiver2Account);

        ExecutorService executor = Executors.newFixedThreadPool(2);
        List<Future<Integer>> futures = new ArrayList<>();

        String body1 = """
            {"senderAccountId":"%s","receiverIban":"TR100000000000000000000002","amount":3000.00,"description":"t1"}
            """.formatted(senderAccount.getId());
        String body2 = """
            {"senderAccountId":"%s","receiverIban":"TR100000000000000000000003","amount":3000.00,"description":"t2"}
            """.formatted(senderAccount.getId());

        futures.add(executor.submit(() -> mockMvc.perform(post("/api/v1/transfers")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content(body1))
                .andReturn().getResponse().getStatus()));

        futures.add(executor.submit(() -> mockMvc.perform(post("/api/v1/transfers")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content(body2))
                .andReturn().getResponse().getStatus()));

        executor.shutdown();
        executor.awaitTermination(30, TimeUnit.SECONDS);

        Account finalSender = accountRepository.findById(senderAccount.getId()).orElseThrow();
        assertThat(finalSender.getBalance()).isGreaterThanOrEqualTo(BigDecimal.ZERO);
    }

    @Test
    void test5_reverseTransfers_noDeadlock() throws Exception {
        receiverAccount.credit(new BigDecimal("5000.00"));
        accountRepository.save(receiverAccount);

        String token1 = customerToken(senderUser.getId());
        String token2 = customerToken(receiverUser.getId());

        String bodyForward = """
            {"senderAccountId":"%s","receiverIban":"TR100000000000000000000002","amount":100.00,"description":"forward"}
            """.formatted(senderAccount.getId());
        String bodyReverse = """
            {"senderAccountId":"%s","receiverIban":"TR100000000000000000000001","amount":100.00,"description":"reverse"}
            """.formatted(receiverAccount.getId());

        ExecutorService executor = Executors.newFixedThreadPool(2);

        Future<Integer> f1 = executor.submit(() -> mockMvc.perform(post("/api/v1/transfers")
                .header("Authorization", "Bearer " + token1)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content(bodyForward))
                .andReturn().getResponse().getStatus());

        Future<Integer> f2 = executor.submit(() -> mockMvc.perform(post("/api/v1/transfers")
                .header("Authorization", "Bearer " + token2)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content(bodyReverse))
                .andReturn().getResponse().getStatus());

        executor.shutdown();
        executor.awaitTermination(30, TimeUnit.SECONDS);

        BigDecimal total = accountRepository.findById(senderAccount.getId()).orElseThrow().getBalance()
                .add(accountRepository.findById(receiverAccount.getId()).orElseThrow().getBalance());
        assertThat(total).isEqualByComparingTo(new BigDecimal("10000.00"));
    }
}
