import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api, ApiError } from '../api'
import type { LoanResponse } from '../types'

const schema = z.object({
  requestedAmount: z.coerce.number().min(0.01, 'Tutar en az 0.01 olmalidir.'),
  termMonths: z.coerce.number().int().min(1, 'Vade en az 1 ay olmalidir.'),
})

type FormData = z.infer<typeof schema>

export function LoansPage() {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const loansQuery = useQuery({
    queryKey: ['loans'],
    queryFn: () => api.get<LoanResponse[]>('/loans/my-loans'),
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
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata olustu.')
    }
  }

  const statusLabel = (status: string) => {
    switch (status) {
      case 'PENDING': return { text: 'Beklemede', cls: 'bg-yellow-100 text-yellow-800' }
      case 'AI_REVIEWED': return { text: 'AI Incelendi', cls: 'bg-blue-100 text-blue-800' }
      case 'APPROVED': return { text: 'Onayli', cls: 'bg-green-100 text-green-800' }
      case 'REJECTED': return { text: 'Reddedildi', cls: 'bg-red-100 text-red-800' }
      default: return { text: status, cls: 'bg-gray-100 text-gray-800' }
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Kredi Basvurusu</h1>

      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4">{error}</div>}
      {success && <div className="bg-green-50 text-green-700 px-4 py-3 rounded-lg mb-4">Kredi basvurunuz alindi!</div>}

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl shadow p-6 space-y-4 max-w-lg mb-8">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Talep Edilen Tutar (TRY)</label>
          <input {...register('requestedAmount')} type="number" step="0.01"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
          {errors.requestedAmount && <p className="text-red-500 text-sm mt-1">{errors.requestedAmount.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Vade (Ay)</label>
          <input {...register('termMonths')} type="number"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
          {errors.termMonths && <p className="text-red-500 text-sm mt-1">{errors.termMonths.message}</p>}
        </div>
        <button type="submit" disabled={isSubmitting}
          className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50">
          {isSubmitting ? 'Gonderiliyor...' : 'Basvuru Yap'}
        </button>
      </form>

      <h2 className="text-xl font-bold text-gray-800 mb-4">Basvurularim</h2>
      {loansQuery.isLoading && <p className="text-gray-500">Yukleniyor...</p>}
      {loansQuery.data && loansQuery.data.length === 0 && <p className="text-gray-500">Henuz basvurunuz yok.</p>}

      <div className="space-y-4">
        {loansQuery.data?.map(loan => {
          const s = statusLabel(loan.loanStatus)
          return (
            <div key={loan.id} className="bg-white rounded-xl shadow p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-lg font-semibold">{loan.requestedAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY</span>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${s.cls}`}>{s.text}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
                <div>Vade: {loan.termMonths} ay</div>
                <div>Tarih: {new Date(loan.createdAt).toLocaleDateString('tr-TR')}</div>
                {loan.aiRiskScore !== null && <div>Risk Skoru: {loan.aiRiskScore}</div>}
                {loan.aiRiskLevel && <div>Risk Seviyesi: {loan.aiRiskLevel}</div>}
                {loan.aiRecommendation && <div>Oneri: {loan.aiRecommendation}</div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
