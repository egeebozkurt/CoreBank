export interface ErrorResponse {
  code: string
  message: string
  timestamp: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
  role: string
}

export interface CustomerResponse {
  id: string
  firstName: string
  lastName: string
  identityNumber: string
  phoneNumber: string
  monthlyIncome: number
  kycStatus: string
  createdAt: string
}

export interface KycDecisionResponse {
  id: string
  kycStatus: string
}

export interface LoanDecisionResponse {
  id: string
  loanStatus: string
  reviewedBy: string
  reviewedAt: string
}

export interface LoanReviewQueueResponse {
  id: string
  customerFirstName: string
  customerLastName: string
  requestedAmount: number
  termMonths: number
  aiRiskScore: number | null
  aiRiskLevel: string | null
  aiRiskSummary: string | null
  aiRecommendation: string | null
  createdAt: string
}
