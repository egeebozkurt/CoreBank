package com.corebank.loan.infrastructure;

import com.corebank.loan.domain.LoanApplication;
import com.corebank.loan.domain.LoanStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LoanApplicationRepository extends JpaRepository<LoanApplication, UUID> {

    List<LoanApplication> findByCustomerId(UUID customerId);

    List<LoanApplication> findByLoanStatus(LoanStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from LoanApplication l where l.id = :id")
    Optional<LoanApplication> findByIdForUpdate(@Param("id") UUID id);

    @Query("select l from LoanApplication l where l.loanStatus = 'PENDING' and l.aiNextRetryAt is not null and l.aiNextRetryAt <= :now")
    List<LoanApplication> findPendingRetries(@Param("now") Instant now);

    @Query("SELECT COALESCE(SUM(l.requestedAmount), 0) FROM LoanApplication l WHERE l.loanStatus = 'APPROVED'")
    java.math.BigDecimal sumApprovedLoanVolume();

    @Query("SELECT l.aiRiskLevel, COUNT(l) FROM LoanApplication l WHERE l.aiRiskLevel IS NOT NULL GROUP BY l.aiRiskLevel")
    List<Object[]> countByRiskLevel();

    @Query("SELECT l.loanStatus, COUNT(l) FROM LoanApplication l GROUP BY l.loanStatus")
    List<Object[]> countByLoanStatus();

    @Query("SELECT l FROM LoanApplication l WHERE l.aiRiskLevel = com.corebank.loan.domain.AiRiskLevel.HIGH AND l.loanStatus = com.corebank.loan.domain.LoanStatus.AI_REVIEWED ORDER BY l.createdAt DESC")
    List<LoanApplication> findHighRiskPendingReview();
}
