import type { ErrorResponse } from './types'
import { isDemoMode } from './auth'
import { demoGet, demoPost } from './demoApi'

const BASE_URL = '/api/v1'

export class ApiError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (isDemoMode()) {
    try {
      const method = (options.method || 'GET').toUpperCase()
      if (method === 'POST') {
        const parsed = options.body ? JSON.parse(String(options.body)) : undefined
        return await demoPost<T>(path, parsed)
      }
      return await demoGet<T>(path)
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Demo işlem hatası.'
      throw new ApiError('DEMO_ERROR', message)
    }
  }

  const token = sessionStorage.getItem('token')
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers })

  if (res.status === 401) {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('role')
    window.location.href = '/login'
    throw new ApiError('UNAUTHORIZED', 'Oturum süresi doldu.')
  }

  if (!res.ok) {
    const err: ErrorResponse = await res.json().catch(() => ({
      code: 'UNKNOWN',
      message: 'Bir hata oluştu.',
      timestamp: new Date().toISOString(),
    }))
    throw new ApiError(err.code, err.message)
  }

  if (res.status === 204) return undefined as T
  return res.json()
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown, extraHeaders?: Record<string, string>) =>
    request<T>(path, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
      headers: extraHeaders,
    }),
}
