export const DEMO_TOKEN = 'demo-token'

export function getToken(): string | null {
  return sessionStorage.getItem('token')
}

export function getRole(): string | null {
  return sessionStorage.getItem('role')
}

export function setAuth(token: string, role: string) {
  sessionStorage.setItem('token', token)
  sessionStorage.setItem('role', role)
}

export function startCustomerDemoAuth() {
  setAuth(DEMO_TOKEN, 'CUSTOMER')
}

export function isDemoMode(): boolean {
  return getToken() === DEMO_TOKEN
}

export function clearAuth() {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('role')
}

export function isAuthenticated(): boolean {
  return !!getToken()
}
