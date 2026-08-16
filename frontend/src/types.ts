export interface ErrorResponse {
  code: string
  message: string
  timestamp: string
}

export interface RegisterRequest {
  email: string
  password: string
}

export interface RegisterResponse {
  id: string
  email: string
  role: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
  role: string
}

export interface CreateCustomerRequest {
  firstName: string
  lastName: string
  identityNumber: string
  phoneNumber?: string
  monthlyIncome: number
}

export interface CreateCustomerResponse {
  id: string
  kycStatus: string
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

export interface AccountResponse {
  id: string
  iban: string
  balance: number
  currency: string
  isActive: boolean
}

export interface TransferRequest {
  senderAccountId: string
  receiverIban: string
  amount: number
  description?: string
}

export interface TransferResponse {
  id: string
  senderAccountId: string
  receiverIban: string
  amount: number
  description: string
  status: string
  createdAt: string
}

export interface LoanApplyRequest {
  requestedAmount: number
  termMonths: number
}

export interface LoanApplyResponse {
  id: string
  loanStatus: string
  createdAt: string
}

export interface LoanResponse {
  id: string
  requestedAmount: number
  termMonths: number
  loanStatus: string
  aiRiskScore: number | null
  aiRiskLevel: string | null
  aiRiskSummary: string | null
  aiRecommendation: string | null
  createdAt: string
  reviewedAt: string | null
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
