package com.corebank.auth.application;

import com.corebank.auth.api.LoginRequest;
import com.corebank.auth.api.LoginResponse;
import com.corebank.auth.api.RegisterRequest;
import com.corebank.auth.api.RegisterResponse;
import com.corebank.auth.domain.User;
import com.corebank.auth.domain.UserRole;
import com.corebank.auth.infrastructure.UserRepository;
import com.corebank.common.BusinessException;
import com.corebank.common.ErrorCode;
import com.corebank.config.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new BusinessException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        User user = new User(
                request.email(),
                passwordEncoder.encode(request.password()),
                UserRole.CUSTOMER
        );
        userRepository.save(user);

        return new RegisterResponse(user.getId(), user.getEmail(), user.getRole().name());
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new RuntimeException("Geçersiz e-posta veya şifre."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new RuntimeException("Geçersiz e-posta veya şifre.");
        }

        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return new LoginResponse(token, user.getRole().name());
    }
}
