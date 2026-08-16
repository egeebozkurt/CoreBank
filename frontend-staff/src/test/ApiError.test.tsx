import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { StaffKycPage } from '../pages/StaffKycPage'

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
        <StaffKycPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('API Error Display', () => {
  it('shows error message from API on KYC page', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([{
        id: '123',
        firstName: 'Test',
        lastName: 'User',
        identityNumber: '12345678901',
        phoneNumber: null,
        monthlyIncome: 5000,
        kycStatus: 'PENDING_KYC',
        createdAt: '2026-01-01T00:00:00Z',
      }]), { status: 200, headers: { 'Content-Type': 'application/json' } })
    )

    renderWithProviders()

    await waitFor(() => {
      expect(screen.getByText('Test User')).toBeInTheDocument()
    })

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({
        code: 'KYC_ALREADY_FINALIZED',
        message: 'KYC durumu zaten kesinleşmiş.',
        timestamp: '2026-01-01T00:00:00Z',
      }), { status: 409, headers: { 'Content-Type': 'application/json' } })
    )

    const approveButton = screen.getByText('Onayla')
    await userEvent.click(approveButton)

    await waitFor(() => {
      expect(screen.getByText('KYC durumu zaten kesinleşmiş.')).toBeInTheDocument()
    })
  })
})
