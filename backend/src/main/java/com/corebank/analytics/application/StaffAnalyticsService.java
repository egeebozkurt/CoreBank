package com.corebank.analytics.application;

import com.corebank.analytics.api.AnalyticsSummaryResponse;
import com.corebank.analytics.api.AnalyticsSummaryResponse.HighRiskLoanItem;
import com.corebank.customer.domain.Customer;
import com.corebank.customer.domain.KycStatus;
import com.corebank.customer.infrastructure.CustomerRepository;
import com.corebank.loan.domain.AiRiskLevel;
import com.corebank.loan.domain.LoanApplication;
import com.corebank.loan.domain.LoanStatus;
import com.corebank.loan.infrastructure.LoanApplicationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class StaffAnalyticsService {

    private final CustomerRepository customerRepository;
    private final LoanApplicationRepository loanRepository;

    public StaffAnalyticsService(CustomerRepository customerRepository,
                                 LoanApplicationRepository loanRepository) {
        this.customerRepository = customerRepository;
        this.loanRepository = loanRepository;
    }

    @Transactional(readOnly = true)
    public AnalyticsSummaryResponse getSummary() {
        long totalCustomers = customerRepository.count();
        long pendingKyc = customerRepository.countByKycStatus(KycStatus.PENDING_KYC);
        long approvedKyc = customerRepository.countByKycStatus(KycStatus.APPROVED);

        long totalLoans = loanRepository.count();
        var approvedVolume = loanRepository.sumApprovedLoanVolume();

        Map<String, Long> riskDist = new LinkedHashMap<>();
        for (Object[] row : loanRepository.countByRiskLevel()) {
            AiRiskLevel level = (AiRiskLevel) row[0];
            Long count = (Long) row[1];
            riskDist.put(level.name(), count);
        }

        Map<String, Long> statusSummary = new LinkedHashMap<>();
        for (Object[] row : loanRepository.countByLoanStatus()) {
            LoanStatus status = (LoanStatus) row[0];
            Long count = (Long) row[1];
            statusSummary.put(status.name(), count);
        }

        List<LoanApplication> highRisk = loanRepository.findHighRiskPendingReview();
        List<HighRiskLoanItem> highRiskItems = highRisk.stream()
                .limit(5)
                .map(loan -> {
                    Customer c = customerRepository.findById(loan.getCustomerId()).orElse(null);
                    return new HighRiskLoanItem(
                            loan.getId().toString(),
                            c != null ? c.getFirstName() : "-",
                            c != null ? c.getLastName() : "-",
                            loan.getRequestedAmount(),
                            loan.getTermMonths(),
                            loan.getAiRiskScore(),
                            loan.getAiRiskSummary(),
                            loan.getCreatedAt().toString()
                    );
                })
                .toList();

        return new AnalyticsSummaryResponse(
                totalCustomers, pendingKyc, approvedKyc,
                totalLoans, approvedVolume,
                riskDist, statusSummary, highRiskItems
        );
    }
}
