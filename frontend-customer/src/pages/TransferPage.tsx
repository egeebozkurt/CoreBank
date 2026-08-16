import { useState, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api, ApiError } from '../api'
import type { AccountResponse, TransferResponse } from '../types'

const schema = z.object({
  senderAccountId: z.string().min(1, 'Gönderici hesap seçilmelidir.'),
  receiverIban: z.string().min(1, 'Alıcı IBAN gereklidir.'),
  amount: z.coerce.number().min(0.01, 'Tutar en az 0.01 olmalıdır.'),
  description: z.string().optional(),
})

type FormData = z.infer<typeof schema>

export function TransferPage() {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<TransferResponse | null>(null)
  const isSubmittingRef = useRef(false)
  const queryClient = useQueryClient()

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
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata oluştu.')
    } finally {
      isSubmittingRef.current = false
    }
  }

  return (
    <div className="animate-slide-up max-w-lg mx-auto">
      <div className="card p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">Para Transferi</h1>
        <p className="text-gray-400 text-sm text-center mb-6">Hesaplar arası para gönderin</p>

        {error && (
          <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-emerald-50 text-emerald-700 px-4 py-3 rounded-xl mb-4 text-sm">
            Transfer başarılı! {success.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY gönderildi.
          </div>
        )}

        {accountsQuery.isLoading && (
          <div className="flex items-center justify-center py-6 gap-2">
            <div className="w-4 h-4 rounded-full bg-gray-300 animate-pulse" />
            <p className="text-gray-400 text-sm">Hesaplar yükleniyor...</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="text-gray-500 text-sm font-medium mb-1 block">Gönderici Hesap</label>
            <select {...register('senderAccountId')} className="input-field pr-10">
              <option value="">Hesap seçiniz</option>
              {accountsQuery.data?.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.iban} - {acc.balance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {acc.currency}
                </option>
              ))}
            </select>
            {errors.senderAccountId && <p className="text-red-500 text-xs mt-1.5">{errors.senderAccountId.message}</p>}
          </div>
          <div>
            <label className="text-gray-500 text-sm font-medium mb-1 block">Alıcı IBAN</label>
            <input {...register('receiverIban')} className="input-field" placeholder="TR..." />
            {errors.receiverIban && <p className="text-red-500 text-xs mt-1.5">{errors.receiverIban.message}</p>}
          </div>
          <div>
            <label className="text-gray-500 text-sm font-medium mb-1 block">Tutar (TRY)</label>
            <input {...register('amount')} type="number" step="0.01" className="input-field" />
            {errors.amount && <p className="text-red-500 text-xs mt-1.5">{errors.amount.message}</p>}
          </div>
          <div>
            <label className="text-gray-500 text-sm font-medium mb-1 block">Açıklama</label>
            <input {...register('description')} className="input-field" placeholder="Opsiyonel" />
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Gönderiliyor...' : 'Transfer Yap'}
          </button>
        </form>
      </div>
    </div>
  )
}
