package com.corebank.customer.api;

import com.corebank.customer.application.CustomerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @PostMapping
    public ResponseEntity<CreateCustomerResponse> createCustomer(
            @AuthenticationPrincipal UUID userId,
            @Valid @RequestBody CreateCustomerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(customerService.createCustomer(userId, request));
    }

    @GetMapping("/me")
    public ResponseEntity<CustomerResponse> getMyProfile(@AuthenticationPrincipal UUID userId) {
        return ResponseEntity.ok(customerService.getMyProfile(userId));
    }

    @GetMapping("/pending")
    public ResponseEntity<List<CustomerResponse>> getPendingCustomers() {
        return ResponseEntity.ok(customerService.getPendingCustomers());
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<KycDecisionResponse> approveCustomer(
            @PathVariable UUID id,
            @AuthenticationPrincipal UUID staffUserId) {
        return ResponseEntity.ok(customerService.approveCustomer(id, staffUserId));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<KycDecisionResponse> rejectCustomer(
            @PathVariable UUID id,
            @AuthenticationPrincipal UUID staffUserId) {
        return ResponseEntity.ok(customerService.rejectCustomer(id, staffUserId));
    }
}
