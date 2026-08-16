package com.corebank.account.application;

import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.HashSet;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Testcontainers
class IbanGenerationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("corebank_test")
            .withUsername("test")
            .withPassword("test");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    private AccountService accountService;

    @RepeatedTest(20)
    void generatedIbanShouldHaveValidMod97Checksum() {
        String iban = accountService.generateIban();

        assertEquals(26, iban.length(), "TR IBAN must be 26 characters");
        assertTrue(iban.startsWith("TR"), "Must start with TR");

        String rearranged = iban.substring(4) + iban.substring(0, 4);
        StringBuilder numeric = new StringBuilder();
        for (char c : rearranged.toCharArray()) {
            if (Character.isLetter(c)) {
                numeric.append(Character.toUpperCase(c) - 'A' + 10);
            } else {
                numeric.append(c);
            }
        }

        int remainder = 0;
        for (char c : numeric.toString().toCharArray()) {
            remainder = (remainder * 10 + (c - '0')) % 97;
        }
        assertEquals(1, remainder, "IBAN mod-97 checksum must equal 1, got " + remainder + " for " + iban);
    }

    @Test
    void generatedIbansShouldBeUnique() {
        Set<String> ibans = new HashSet<>();
        for (int i = 0; i < 100; i++) {
            ibans.add(accountService.generateIban());
        }
        assertEquals(100, ibans.size(), "100 generated IBANs should all be unique");
    }
}
