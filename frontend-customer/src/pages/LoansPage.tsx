import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api, ApiError } from '../api'
import type { LoanResponse } from '../types'

const schema = z.object({
  requestedAmount: z.coerce.number().min(0.01, 'Tutar en az 0.01 olmalıdır.'),
  termMonths: z.coerce.number().int().min(1, 'Vade en az 1 ay olmalıdır.'),
})

type FormData = z.infer<typeof schema>

export function LoansPage() {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const queryClient = useQueryClient()

  const loansQuery = useQuery({
    queryKey: ['loans'],
    queryFn: () => api.get<LoanResponse[]>('/loans/my-loans'),
    refetchInterval: 10_000,
  })

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setError(null)
    setSuccess(false)
    try {
      await api.post('/loans/apply', data)
      setSuccess(true)
      reset()
      loansQuery.refetch()
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata oluştu.')
    }
  }

  const statusLabel = (status: string) => {
    switch (status) {
      case 'PENDING': return { text: 'Beklemede', cls: 'bg-amber-100 text-amber-700' }
      case 'AI_REVIEWED': return { text: 'AI İncelendi', cls: 'bg-blue-100 text-blue-700' }
      case 'APPROVED': return { text: 'Onaylı', cls: 'bg-emerald-100 text-emerald-700' }
      case 'REJECTED': return { text: 'Reddedildi', cls: 'bg-red-100 text-red-700' }
      default: return { text: status, cls: 'bg-gray-100 text-gray-700' }
    }
  }

  return (
    <div className="animate-slide-up max-w-lg mx-auto">
      <div className="card p-8 mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">Kredi Başvurusu</h1>
        <p className="text-gray-400 text-sm text-center mb-6">Kredi başvurunuzu oluşturun</p>

        {error && (
          <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-emerald-50 text-emerald-700 px-4 py-3 rounded-xl mb-4 text-sm">
            Kredi başvurunuz alındı!
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="text-gray-500 text-sm font-medium mb-1 block">Talep Edilen Tutar (TRY)</label>
            <input {...register('requestedAmount')} type="number" step="0.01" className="input-field" />
            {errors.requestedAmount && <p className="text-red-500 text-xs mt-1.5">{errors.requestedAmount.message}</p>}
          </div>
          <div>
            <label className="text-gray-500 text-sm font-medium mb-1 block">Vade (Ay)</label>
            <input {...register('termMonths')} type="number" className="input-field" />
            {errors.termMonths && <p className="text-red-500 text-xs mt-1.5">{errors.termMonths.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Gönderiliyor...' : 'Başvuru Yap'}
          </button>
        </form>
      </div>

      <div className="card p-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4 text-center">Başvurularım</h2>
        {loansQuery.isLoading && <p className="text-gray-400 animate-pulse text-center">Yükleniyor...</p>}
        {loansQuery.data && loansQuery.data.length === 0 && <p className="text-gray-400 text-center">Henüz başvurunuz yok.</p>}

        <div className="space-y-4">
          {loansQuery.data?.map(loan => {
            const s = statusLabel(loan.loanStatus)
            return (
              <div key={loan.id} className="bg-gray-50 rounded-xl p-5 transition-all duration-300 hover:bg-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-lg font-bold text-gray-900">
                    {loan.requestedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${s.cls}`}>{s.text}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm text-gray-500">
                  <div>Vade: {loan.termMonths} ay</div>
                  <div>Tarih: {new Date(loan.createdAt).toLocaleDateString('tr-TR')}</div>
                  {loan.aiRiskScore !== null && <div>Risk Skoru: {loan.aiRiskScore}</div>}
                  {loan.aiRiskLevel && <div>Risk Seviyesi: {loan.aiRiskLevel}</div>}
                  {loan.aiRecommendation && <div>Öneri: {loan.aiRecommendation}</div>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
