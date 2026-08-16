import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../api'
import type { LoanReviewQueueResponse } from '../types'

export function StaffLoansPage() {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const queueQuery = useQuery({
    queryKey: ['loanReviewQueue'],
    queryFn: () => api.get<LoanReviewQueueResponse[]>('/loans/review-queue'),
  })

  const handleDecision = async (id: string, action: 'approve' | 'reject') => {
    setError(null)
    setLoadingId(id)
    try {
      await api.post(`/loans/${id}/${action}`)
      queryClient.invalidateQueries({ queryKey: ['loanReviewQueue'] })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata olustu.')
    } finally {
      setLoadingId(null)
    }
  }

  const riskColor = (level: string | null) => {
    switch (level) {
      case 'LOW': return 'bg-green-100 text-green-800'
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800'
      case 'HIGH': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Kredi Onay Kuyrugu</h1>
      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4">{error}</div>}

      {queueQuery.isLoading && <p className="text-gray-500">Yukleniyor...</p>}
      {queueQuery.data && queueQuery.data.length === 0 && (
        <p className="text-gray-500">Onay bekleyen kredi basvurusu bulunmamaktadir.</p>
      )}

      <div className="space-y-4">
        {queueQuery.data?.map(loan => (
          <div key={loan.id} className="bg-white rounded-xl shadow p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-lg font-semibold">{loan.customerFirstName} {loan.customerLastName}</h3>
                <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 mt-2">
                  <div>Tutar: {loan.requestedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY</div>
                  <div>Vade: {loan.termMonths} ay</div>
                  <div>Tarih: {new Date(loan.createdAt).toLocaleDateString('tr-TR')}</div>
                  {loan.aiRiskScore !== null && <div>Risk Skoru: {loan.aiRiskScore}</div>}
                </div>
                {loan.aiRiskLevel && (
                  <div className="mt-2">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${riskColor(loan.aiRiskLevel)}`}>
                      {loan.aiRiskLevel}
                    </span>
                    {loan.aiRecommendation && (
                      <span className="ml-2 text-xs text-gray-500">Oneri: {loan.aiRecommendation}</span>
                    )}
                  </div>
                )}
                {loan.aiRiskSummary && (
                  <p className="text-sm text-gray-500 mt-2 italic">{loan.aiRiskSummary}</p>
                )}
              </div>
              <div className="flex flex-col space-y-2 ml-4">
                <button
                  onClick={() => handleDecision(loan.id, 'approve')}
                  disabled={loadingId === loan.id}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition disabled:opacity-50">
                  Onayla
                </button>
                <button
                  onClick={() => handleDecision(loan.id, 'reject')}
                  disabled={loadingId === loan.id}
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
