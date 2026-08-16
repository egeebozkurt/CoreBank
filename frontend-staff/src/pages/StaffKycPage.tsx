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
  })

  const handleDecision = async (id: string, action: 'approve' | 'reject') => {
    setError(null)
    setLoadingId(id)
    try {
      await api.post(`/customers/${id}/${action}`)
      queryClient.invalidateQueries({ queryKey: ['pendingKyc'] })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata olustu.')
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">KYC Onay Bekleyenler</h1>
      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4">{error}</div>}

      {pendingQuery.isLoading && <p className="text-gray-500">Yukleniyor...</p>}
      {pendingQuery.data && pendingQuery.data.length === 0 && (
        <p className="text-gray-500">Onay bekleyen musteri bulunmamaktadir.</p>
      )}

      <div className="space-y-4">
        {pendingQuery.data?.map(customer => (
          <div key={customer.id} className="bg-white rounded-xl shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">{customer.firstName} {customer.lastName}</h3>
                <div className="text-sm text-gray-600 mt-1 space-y-1">
                  <div>Gelir: {customer.monthlyIncome.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY</div>
                  <div>Tarih: {new Date(customer.createdAt).toLocaleDateString('tr-TR')}</div>
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => handleDecision(customer.id, 'approve')}
                  disabled={loadingId === customer.id}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition disabled:opacity-50">
                  Onayla
                </button>
                <button
                  onClick={() => handleDecision(customer.id, 'reject')}
                  disabled={loadingId === customer.id}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition disabled:opacity-50">
                  Reddet
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
