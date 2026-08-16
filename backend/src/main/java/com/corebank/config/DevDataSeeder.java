package com.corebank.config;

import com.corebank.auth.infrastructure.UserRepository;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
@Profile("dev")
public class DevDataSeeder {

    @Bean
    ApplicationRunner fixSeedPasswords(UserRepository userRepository, PasswordEncoder encoder) {
        return args -> {
            String correctHash = encoder.encode("password123");
            userRepository.findByEmail("staff@corebank.com").ifPresent(u -> {
                if (!encoder.matches("password123", u.getPasswordHash())) {
                    userRepository.updatePasswordHash(u.getId(), correctHash);
                }
            });
            userRepository.findByEmail("customer@corebank.com").ifPresent(u -> {
                if (!encoder.matches("password123", u.getPasswordHash())) {
                    userRepository.updatePasswordHash(u.getId(), correctHash);
                }
            });
            userRepository.findByEmail("pending@corebank.com").ifPresent(u -> {
                if (!encoder.matches("password123", u.getPasswordHash())) {
                    userRepository.updatePasswordHash(u.getId(), correctHash);
                }
            });
        };
    }
}
