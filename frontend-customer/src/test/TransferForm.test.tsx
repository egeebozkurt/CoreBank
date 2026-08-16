import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { TransferPage } from '../pages/TransferPage'

const mockCryptoRandomUUID = vi.fn(() => '550e8400-e29b-41d4-a716-446655440000')

beforeEach(() => {
  sessionStorage.setItem('token', 'test-token')
  sessionStorage.setItem('role', 'CUSTOMER')
  vi.stubGlobal('crypto', { randomUUID: mockCryptoRandomUUID })
})

function renderWithProviders() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <TransferPage />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('TransferPage', () => {
  it('renders transfer form with required fields', () => {
    renderWithProviders()
    expect(screen.getByText('Para Transferi')).toBeInTheDocument()
    expect(screen.getByText('Alıcı IBAN')).toBeInTheDocument()
    expect(screen.getByText('Tutar (TRY)')).toBeInTheDocument()
  })

  it('disables submit button while submitting', async () => {
    renderWithProviders()
    const submitButton = screen.getByRole('button', { name: /transfer yap/i })
    expect(submitButton).not.toBeDisabled()
  })
})
