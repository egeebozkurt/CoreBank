import type {
  AccountResponse,
  CreateCustomerRequest,
  CreateCustomerResponse,
  CustomerResponse,
  LoanApplyRequest,
  LoanApplyResponse,
  LoanResponse,
  NotificationResponse,
  TransactionResponse,
  TransferRequest,
  TransferResponse,
} from './types'

const DEMO_STORAGE_KEY = 'corebank_customer_demo_v1'

interface DemoState {
  customer: CustomerResponse
  accounts: AccountResponse[]
  transactions: Record<string, TransactionResponse[]>
  loans: LoanResponse[]
  notifications: NotificationResponse[]
}

function createInitialState(): DemoState {
  const now = new Date().toISOString()
  const accountId = 'demo-acc-1'
  return {
    customer: {
      id: 'demo-cust-1',
      firstName: 'Demo',
      lastName: 'Müşteri',
      identityNumber: '12345678901',
      phoneNumber: '05551234567',
      monthlyIncome: 45000,
      kycStatus: 'APPROVED',
      createdAt: now,
    },
    accounts: [
      {
        id: accountId,
        iban: 'TR330006100519786457841326',
        balance: 25000,
        currency: 'TRY',
        isActive: true,
      },
    ],
    transactions: {
      [accountId]: [
        {
          id: 'demo-tx-1',
          type: 'CREDIT',
          amount: 30000,
          balanceAfter: 30000,
          description: 'Demo Açılış Bakiyesi',
          createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
        },
        {
          id: 'demo-tx-2',
          type: 'DEBIT',
          amount: 5000,
          balanceAfter: 25000,
          description: 'Örnek Kira Ödemesi (Demo)',
          createdAt: new Date(Date.now() - 86400000).toISOString(),
        },
      ],
    },
    loans: [
      {
        id: 'demo-loan-1',
        requestedAmount: 50000,
        termMonths: 12,
        loanStatus: 'APPROVED',
        aiRiskScore: 22,
        aiRiskLevel: 'LOW',
        aiRiskSummary: 'Demo analiz: Düzenli gelir ve düşük borç oranı.',
        aiRecommendation: 'APPROVE',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        reviewedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      },
    ],
    notifications: [
      {
        id: 'demo-notif-1',
        message: 'Demo moduna hoş geldiniz. İşlemler tarayıcınızda (LocalStorage) simüle edilir.',
        read: false,
        createdAt: now,
      },
    ],
  }
}

function loadState(): DemoState {
  const raw = localStorage.getItem(DEMO_STORAGE_KEY)
  if (!raw) {
    const initial = createInitialState()
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial))
    return initial
  }
  try {
    return JSON.parse(raw) as DemoState
  } catch {
    const initial = createInitialState()
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial))
    return initial
  }
}

function saveState(state: DemoState) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state))
}

export function resetCustomerDemoState() {
  const initial = createInitialState()
  saveState(initial)
}

export async function demoGet<T>(path: string): Promise<T> {
  const state = loadState()

  if (path === '/customers/me') return state.customer as T
  if (path === '/accounts/my-accounts') return state.accounts as T
  if (path === '/loans/my-loans') return state.loans as T
  if (path === '/notifications') return state.notifications as T
  if (path === '/notifications/unread-count') {
    return state.notifications.filter((n) => !n.read).length as T
  }

  const txMatch = path.match(/^\/accounts\/([^/]+)\/transactions(?:\?type=(CREDIT|DEBIT))?$/)
  if (txMatch) {
    const [, accountId, typeFilter] = txMatch
    const list = state.transactions[accountId] || []
    const filtered = typeFilter ? list.filter((t) => t.type === typeFilter) : list
    return filtered as T
  }

  throw new Error(`Demo GET endpoint tanımlı değil: ${path}`)
}

export async function demoPost<T>(path: string, body?: unknown): Promise<T> {
  const state = loadState()
  const now = new Date().toISOString()

  if (path === '/notifications/read-all') {
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }))
    saveState(state)
    return undefined as T
  }

  if (path === '/customers') {
    const req = body as CreateCustomerRequest
    state.customer = {
      ...state.customer,
      firstName: req.firstName,
      lastName: req.lastName,
      identityNumber: req.identityNumber,
      phoneNumber: req.phoneNumber || '',
      monthlyIncome: req.monthlyIncome,
      kycStatus: 'APPROVED',
    }
    saveState(state)
    const res: CreateCustomerResponse = { id: state.customer.id, kycStatus: 'APPROVED' }
    return res as T
  }

  if (path === '/transfers') {
    const req = body as TransferRequest
    const acc = state.accounts.find((a) => a.id === req.senderAccountId)
    if (!acc) throw new Error('Gönderen hesap bulunamadı.')
    if (req.amount <= 0) throw new Error('Tutar 0’dan büyük olmalıdır.')
    if (acc.balance < req.amount) throw new Error('Demo hesap bakiyesi yetersiz.')

    acc.balance -= req.amount
    const tx: TransactionResponse = {
      id: `demo-tx-${Date.now()}`,
      type: 'DEBIT',
      amount: req.amount,
      balanceAfter: acc.balance,
      description: req.description || `Transfer -> ${req.receiverIban}`,
      createdAt: now,
    }
    state.transactions[acc.id] = [tx, ...(state.transactions[acc.id] || [])]
    state.notifications.unshift({
      id: `demo-notif-${Date.now()}`,
      message: `Demo Transfer: ${req.amount.toLocaleString('tr-TR')} TRY gönderildi.`,
      read: false,
      createdAt: now,
    })
    saveState(state)

    const res: TransferResponse = {
      id: tx.id,
      senderAccountId: req.senderAccountId,
      receiverIban: req.receiverIban,
      amount: req.amount,
      description: tx.description || '',
      status: 'COMPLETED',
      createdAt: now,
    }
    return res as T
  }

  if (path === '/loans/apply') {
    const req = body as LoanApplyRequest
    const newLoan: LoanResponse = {
      id: `demo-loan-${Date.now()}`,
      requestedAmount: req.requestedAmount,
      termMonths: req.termMonths,
      loanStatus: 'PENDING_REVIEW',
      aiRiskScore: 35,
      aiRiskLevel: 'MEDIUM',
      aiRiskSummary: 'Demo AI değerlendirmesi: Başvuru örnek değerlendirmeye alındı.',
      aiRecommendation: 'MANUAL_REVIEW',
      createdAt: now,
      reviewedAt: null,
    }
    state.loans.unshift(newLoan)
    state.notifications.unshift({
      id: `demo-notif-${Date.now()}`,
      message: `Demo Kredi Başvurusu (${req.requestedAmount.toLocaleString('tr-TR')} TRY) oluşturuldu.`,
      read: false,
      createdAt: now,
    })
    saveState(state)

    const res: LoanApplyResponse = {
      id: newLoan.id,
      loanStatus: newLoan.loanStatus,
      createdAt: now,
    }
    return res as T
  }

  throw new Error(`Demo POST endpoint tanımlı değil: ${path}`)
}
