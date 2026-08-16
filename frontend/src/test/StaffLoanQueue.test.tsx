import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { StaffLoansPage } from '../pages/StaffLoansPage'

beforeEach(() => {
  sessionStorage.setItem('token', 'test-token')
  sessionStorage.setItem('role', 'STAFF')
  vi.restoreAllMocks()
})

function renderWithProviders() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <StaffLoansPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('Staff Loan Queue', () => {
  it('shows only AI_REVIEWED loans in the queue', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([
        {
          id: '1',
          customerFirstName: 'Approved',
          customerLastName: 'User',
          requestedAmount: 50000,
          termMonths: 12,
          aiRiskScore: 55,
          aiRiskLevel: 'MEDIUM',
          aiRiskSummary: 'Orta risk',
          aiRecommendation: 'MANUAL_REVIEW',
          createdAt: '2026-01-01T00:00:00Z',
        },
      ]), { status: 200, headers: { 'Content-Type': 'application/json' } })
    )

    renderWithProviders()

    await waitFor(() => {
      expect(screen.getByText('Approved User')).toBeInTheDocument()
      expect(screen.getByText('MEDIUM')).toBeInTheDocument()
      expect(screen.getByText('Onayla')).toBeInTheDocument()
      expect(screen.getByText('Reddet')).toBeInTheDocument()
    })
  })

  it('shows empty state when no loans in queue', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } })
    )

    renderWithProviders()

    await waitFor(() => {
      expect(screen.getByText('Onay bekleyen kredi basvurusu bulunmamaktadir.')).toBeInTheDocument()
    })
  })
})
