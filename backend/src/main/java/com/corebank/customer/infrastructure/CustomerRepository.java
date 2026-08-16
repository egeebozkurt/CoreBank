package com.corebank.customer.infrastructure;

import com.corebank.customer.domain.Customer;
import com.corebank.customer.domain.KycStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, UUID> {
    Optional<Customer> findByUserId(UUID userId);
    boolean existsByUserId(UUID userId);
    boolean existsByIdentityNumber(String identityNumber);
    List<Customer> findByKycStatus(KycStatus kycStatus);

    long countByKycStatus(KycStatus kycStatus);
}
