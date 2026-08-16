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
    refetchInterval: 10_000,
  })

  const handleDecision = async (id: string, action: 'approve' | 'reject') => {
    setError(null)
    setLoadingId(id)
    try {
      await api.post(`/loans/${id}/${action}`)
      queryClient.invalidateQueries({ queryKey: ['loanReviewQueue'] })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata oluştu.')
    } finally {
      setLoadingId(null)
    }
  }

  const riskColor = (level: string | null) => {
    switch (level) {
      case 'LOW': return 'bg-emerald-100 text-emerald-700'
      case 'MEDIUM': return 'bg-amber-100 text-amber-700'
      case 'HIGH': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-600'
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="card p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">Kredi Onay Kuyrugu</h1>
        <p className="text-gray-400 text-sm text-center mb-6">AI tarafından incelenmiş kredi başvuruları</p>

        {error && (
          <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
            {error}
          </div>
        )}

        {queueQuery.isLoading && <p className="text-gray-400 text-center animate-pulse">Yükleniyor...</p>}
        {queueQuery.data && queueQuery.data.length === 0 && (
          <p className="text-gray-400 text-center py-8">Onay bekleyen kredi başvurusu bulunmamaktadır.</p>
        )}

        <div className="space-y-3">
          {queueQuery.data?.map(loan => (
            <div key={loan.id} className="bg-gray-50 rounded-xl px-5 py-4 transition-all duration-200 hover:bg-gray-100">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-3">
                    <h3 className="text-sm font-semibold text-gray-900">{loan.customerFirstName} {loan.customerLastName}</h3>
                    {loan.aiRiskLevel && (
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${riskColor(loan.aiRiskLevel)}`}>
                        {loan.aiRiskLevel}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400 mt-1.5">
                    <span>Tutar: {loan.requestedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY</span>
                    <span>Vade: {loan.termMonths} ay</span>
                    <span>Tarih: {new Date(loan.createdAt).toLocaleDateString('tr-TR')}</span>
                    {loan.aiRiskScore !== null && <span>Skor: {loan.aiRiskScore}</span>}
                    {loan.aiRecommendation && <span>Öneri: {loan.aiRecommendation}</span>}
                  </div>
                  {loan.aiRiskSummary && (
                    <p className="text-xs text-gray-400 mt-1.5 italic">{loan.aiRiskSummary}</p>
                  )}
                </div>
                <div className="flex items-center space-x-2 ml-4 flex-shrink-0">
                  <button
                    onClick={() => handleDecision(loan.id, 'approve')}
                    disabled={loadingId === loan.id}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-4 py-2 rounded-full transition-all duration-200 disabled:opacity-50">
                    Onayla
                  </button>
                  <button
                    onClick={() => handleDecision(loan.id, 'reject')}
                    disabled={loadingId === loan.id}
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
