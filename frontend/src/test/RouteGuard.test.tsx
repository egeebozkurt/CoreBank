import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { describe, it, expect, beforeEach } from 'vitest'
import { RouteGuard } from '../components/RouteGuard'

beforeEach(() => {
  sessionStorage.clear()
})

describe('RouteGuard', () => {
  it('redirects to login when not authenticated', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={
            <RouteGuard allowedRole="CUSTOMER"><div>Dashboard</div></RouteGuard>
          } />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Login Page')).toBeInTheDocument()
  })

  it('allows access with correct role', () => {
    sessionStorage.setItem('token', 'test-token')
    sessionStorage.setItem('role', 'CUSTOMER')
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={
            <RouteGuard allowedRole="CUSTOMER"><div>Dashboard</div></RouteGuard>
          } />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('redirects CUSTOMER trying to access STAFF route', () => {
    sessionStorage.setItem('token', 'test-token')
    sessionStorage.setItem('role', 'CUSTOMER')
    render(
      <MemoryRouter initialEntries={['/staff/kyc']}>
        <Routes>
          <Route path="/staff/kyc" element={
            <RouteGuard allowedRole="STAFF"><div>Staff KYC</div></RouteGuard>
          } />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Login Page')).toBeInTheDocument()
  })
})
