import type {
  AnalyticsSummaryResponse,
  CustomerResponse,
  KycDecisionResponse,
  LoanDecisionResponse,
  LoanReviewQueueResponse,
  NotificationResponse,
} from './types'

const DEMO_STAFF_STORAGE_KEY = 'corebank_staff_demo_v1'

interface StaffDemoState {
  pendingCustomers: CustomerResponse[]
  reviewQueue: LoanReviewQueueResponse[]
  notifications: NotificationResponse[]
  approvedKycCount: number
  approvedLoanCount: number
  rejectedLoanCount: number
  approvedLoanVolume: number
}

function createInitialState(): StaffDemoState {
  const now = new Date().toISOString()
  return {
    pendingCustomers: [
      {
        id: 'demo-kyc-1',
        firstName: 'Ayşe',
        lastName: 'Yılmaz',
        identityNumber: '23456789012',
        phoneNumber: '05321234567',
        monthlyIncome: 38000,
        kycStatus: 'PENDING',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      },
      {
        id: 'demo-kyc-2',
        firstName: 'Mehmet',
        lastName: 'Kaya',
        identityNumber: '34567890123',
        phoneNumber: '05449876543',
        monthlyIncome: 52000,
        kycStatus: 'PENDING',
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      },
    ],
    reviewQueue: [
      {
        id: 'demo-loan-q1',
        customerFirstName: 'Zeynep',
        customerLastName: 'Demir',
        requestedAmount: 75000,
        termMonths: 24,
        aiRiskScore: 28,
        aiRiskLevel: 'LOW',
        aiRiskSummary: 'Demo AI özeti: Düzenli gelir ve düşük kredi yükü.',
        aiRecommendation: 'APPROVE',
        createdAt: new Date(Date.now() - 7200000).toISOString(),
      },
      {
        id: 'demo-loan-q2',
        customerFirstName: 'Can',
        customerLastName: 'Şahin',
        requestedAmount: 180000,
        termMonths: 36,
        aiRiskScore: 76,
        aiRiskLevel: 'HIGH',
        aiRiskSummary: 'Demo AI özeti: Gelire göre yüksek taksit oranı, manuel inceleme önerilir.',
        aiRecommendation: 'REJECT',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
      },
    ],
    notifications: [
      {
        id: 'demo-staff-notif-1',
        message: 'Personel Demo Modu aktif. KYC ve kredi onaylarını tarayıcıda test edebilirsiniz.',
        read: false,
        createdAt: now,
      },
    ],
    approvedKycCount: 14,
    approvedLoanCount: 9,
    rejectedLoanCount: 2,
    approvedLoanVolume: 640000,
  }
}

function loadState(): StaffDemoState {
  const raw = localStorage.getItem(DEMO_STAFF_STORAGE_KEY)
  if (!raw) {
    const initial = createInitialState()
    localStorage.setItem(DEMO_STAFF_STORAGE_KEY, JSON.stringify(initial))
    return initial
  }
  try {
    return JSON.parse(raw) as StaffDemoState
  } catch {
    const initial = createInitialState()
    localStorage.setItem(DEMO_STAFF_STORAGE_KEY, JSON.stringify(initial))
    return initial
  }
}

function saveState(state: StaffDemoState) {
  localStorage.setItem(DEMO_STAFF_STORAGE_KEY, JSON.stringify(state))
}

export function resetStaffDemoState() {
  saveState(createInitialState())
}

export async function demoGet<T>(path: string): Promise<T> {
  const state = loadState()

  if (path === '/customers/pending') return state.pendingCustomers as T
  if (path === '/loans/review-queue') return state.reviewQueue as T
  if (path === '/notifications') return state.notifications as T
  if (path === '/notifications/unread-count') {
    return state.notifications.filter((n) => !n.read).length as T
  }

  if (path === '/staff/analytics/summary') {
    const highRiskLoans = state.reviewQueue
      .filter((l) => (l.aiRiskScore ?? 0) >= 60)
      .map((l) => ({
        id: l.id,
        customerFirstName: l.customerFirstName,
        customerLastName: l.customerLastName,
        requestedAmount: l.requestedAmount,
        termMonths: l.termMonths,
        aiRiskScore: l.aiRiskScore,
        aiRiskSummary: l.aiRiskSummary,
        createdAt: l.createdAt,
      }))

    const summary: AnalyticsSummaryResponse = {
      totalCustomers: state.approvedKycCount + state.pendingCustomers.length,
      pendingKycCount: state.pendingCustomers.length,
      approvedKycCount: state.approvedKycCount,
      totalLoanApplications: state.approvedLoanCount + state.rejectedLoanCount + state.reviewQueue.length,
      totalApprovedLoanVolume: state.approvedLoanVolume,
      riskDistribution: {
        LOW: state.reviewQueue.filter((l) => l.aiRiskLevel === 'LOW').length + 6,
        MEDIUM: state.reviewQueue.filter((l) => l.aiRiskLevel === 'MEDIUM').length + 3,
        HIGH: state.reviewQueue.filter((l) => l.aiRiskLevel === 'HIGH').length + 1,
      },
      loanStatusSummary: {
        APPROVED: state.approvedLoanCount,
        PENDING_REVIEW: state.reviewQueue.length,
        REJECTED: state.rejectedLoanCount,
      },
      highRiskLoans,
    }
    return summary as T
  }

  throw new Error(`Demo GET endpoint tanımlı değil: ${path}`)
}

export async function demoPost<T>(path: string): Promise<T> {
  const state = loadState()
  const now = new Date().toISOString()

  if (path === '/notifications/read-all') {
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }))
    saveState(state)
    return undefined as T
  }

  const kycMatch = path.match(/^\/customers\/([^/]+)\/(approve|reject)$/)
  if (kycMatch) {
    const [, id, action] = kycMatch
    const target = state.pendingCustomers.find((c) => c.id === id)
    state.pendingCustomers = state.pendingCustomers.filter((c) => c.id !== id)
    if (action === 'approve') state.approvedKycCount += 1

    const status = action === 'approve' ? 'APPROVED' : 'REJECTED'
    if (target) {
      state.notifications.unshift({
        id: `demo-staff-notif-${Date.now()}`,
        message: `Demo KYC: ${target.firstName} ${target.lastName} -> ${status}`,
        read: false,
        createdAt: now,
      })
    }
    saveState(state)
    const res: KycDecisionResponse = { id, kycStatus: status }
    return res as T
  }

  const loanMatch = path.match(/^\/loans\/([^/]+)\/(approve|reject)$/)
  if (loanMatch) {
    const [, id, action] = loanMatch
    const target = state.reviewQueue.find((l) => l.id === id)
    state.reviewQueue = state.reviewQueue.filter((l) => l.id !== id)
    if (action === 'approve') {
      state.approvedLoanCount += 1
      if (target) state.approvedLoanVolume += target.requestedAmount
    } else {
      state.rejectedLoanCount += 1
    }

    const status = action === 'approve' ? 'APPROVED' : 'REJECTED'
    if (target) {
      state.notifications.unshift({
        id: `demo-staff-notif-${Date.now()}`,
        message: `Demo Kredi: ${target.customerFirstName} ${target.customerLastName} -> ${status}`,
        read: false,
        createdAt: now,
      })
    }
    saveState(state)
    const res: LoanDecisionResponse = {
      id,
      loanStatus: status,
      reviewedBy: 'demo-staff@corebank.com',
      reviewedAt: now,
    }
    return res as T
  }

  throw new Error(`Demo POST endpoint tanımlı değil: ${path}`)
}
