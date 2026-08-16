import { useState, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api, ApiError } from '../api'
import type { AccountResponse, TransferResponse } from '../types'

const schema = z.object({
  senderAccountId: z.string().min(1, 'Gonderici hesap secilmelidir.'),
  receiverIban: z.string().min(1, 'Alici IBAN gereklidir.'),
  amount: z.coerce.number().min(0.01, 'Tutar en az 0.01 olmalidir.'),
  description: z.string().optional(),
})

type FormData = z.infer<typeof schema>

export function TransferPage() {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<TransferResponse | null>(null)
  const isSubmittingRef = useRef(false)

  const accountsQuery = useQuery({
    queryKey: ['accounts'],
    queryFn: () => api.get<AccountResponse[]>('/accounts/my-accounts'),
  })

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    if (isSubmittingRef.current) return
    isSubmittingRef.current = true
    setError(null)
    setSuccess(null)

    const idempotencyKey = crypto.randomUUID()

    try {
      const res = await api.post<TransferResponse>('/transfers', {
        senderAccountId: data.senderAccountId,
        receiverIban: data.receiverIban,
        amount: data.amount,
        description: data.description || null,
      }, { 'Idempotency-Key': idempotencyKey })
      setSuccess(res)
      reset()
      accountsQuery.refetch()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata olustu.')
    } finally {
      isSubmittingRef.current = false
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Para Transferi</h1>

      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4">{error}</div>}
      {success && (
        <div className="bg-green-50 text-green-700 px-4 py-3 rounded-lg mb-4">
          Transfer basarili! {success.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY gonderildi.
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl shadow p-6 space-y-4 max-w-lg">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Gonderici Hesap</label>
          <select {...register('senderAccountId')}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none">
            <option value="">Hesap seciniz</option>
            {accountsQuery.data?.map(acc => (
              <option key={acc.id} value={acc.id}>
                {acc.iban} - {acc.balance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {acc.currency}
              </option>
            ))}
          </select>
          {errors.senderAccountId && <p className="text-red-500 text-sm mt-1">{errors.senderAccountId.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Alici IBAN</label>
          <input {...register('receiverIban')}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            placeholder="TR..." />
          {errors.receiverIban && <p className="text-red-500 text-sm mt-1">{errors.receiverIban.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tutar (TRY)</label>
          <input {...register('amount')} type="number" step="0.01"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
          {errors.amount && <p className="text-red-500 text-sm mt-1">{errors.amount.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Aciklama</label>
          <input {...register('description')}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            placeholder="Opsiyonel" />
        </div>
        <button type="submit" disabled={isSubmitting}
          className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50">
          {isSubmitting ? 'Gonderiliyor...' : 'Transfer Yap'}
        </button>
      </form>
    </div>
  )
}
