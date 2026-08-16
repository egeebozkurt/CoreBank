import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../api'
import type { CustomerResponse } from '../types'

export function StaffKycPage() {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const pendingQuery = useQuery({
    queryKey: ['pendingKyc'],
    queryFn: () => api.get<CustomerResponse[]>('/customers/pending'),
    refetchInterval: 10_000,
  })

  const handleDecision = async (id: string, action: 'approve' | 'reject') => {
    setError(null)
    setLoadingId(id)
    try {
      await api.post(`/customers/${id}/${action}`)
      queryClient.invalidateQueries({ queryKey: ['pendingKyc'] })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata oluştu.')
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="card p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">KYC Onay Bekleyenler</h1>
        <p className="text-gray-400 text-sm text-center mb-6">Müşteri kimlik doğrulama başvuruları</p>

        {error && (
          <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
            {error}
          </div>
        )}

        {pendingQuery.isLoading && <p className="text-gray-400 text-center animate-pulse">Yükleniyor...</p>}
        {pendingQuery.data && pendingQuery.data.length === 0 && (
          <p className="text-gray-400 text-center py-8">Onay bekleyen müşteri bulunmamaktadır.</p>
        )}

        <div className="space-y-3">
          {pendingQuery.data?.map(customer => (
            <div key={customer.id} className="bg-gray-50 rounded-xl px-5 py-4 transition-all duration-200 hover:bg-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{customer.firstName} {customer.lastName}</h3>
                  <div className="flex items-center space-x-4 text-xs text-gray-400 mt-1">
                    <span>Gelir: {customer.monthlyIncome.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY</span>
                    <span>Tarih: {new Date(customer.createdAt).toLocaleDateString('tr-TR')}</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleDecision(customer.id, 'approve')}
                    disabled={loadingId === customer.id}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-4 py-2 rounded-full transition-all duration-200 disabled:opacity-50">
                    Onayla
                  </button>
                  <button
                    onClick={() => handleDecision(customer.id, 'reject')}
                    disabled={loadingId === customer.id}
                    className="bg-red-600 hover:bg-red-700 text-white text-xs font-medium px-4 py-2 rounded-full transition-all duration-200 disabled:opacity-50">
                    Reddet
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
