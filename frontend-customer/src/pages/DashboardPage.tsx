import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api, ApiError } from '../api'
import { VirtualAssistant } from '../components/VirtualAssistant'
import type { AccountResponse, CustomerResponse, LoanResponse, CreateCustomerRequest, TransactionResponse } from '../types'

const kycSchema = z.object({
  firstName: z.string().min(1, 'Ad gereklidir.'),
  lastName: z.string().min(1, 'Soyad gereklidir.'),
  identityNumber: z.string().length(11, 'TC Kimlik No 11 haneli olmalıdır.'),
  phoneNumber: z.string().max(11, 'Telefon numarası en fazla 11 haneli olmalıdır.').optional().or(z.literal('')),
  monthlyIncome: z.coerce.number().min(0, 'Gelir 0 veya daha fazla olmalıdır.'),
})

type TxFilter = 'ALL' | 'CREDIT' | 'DEBIT'

export function DashboardPage() {
  const [kycError, setKycError] = useState<string | null>(null)
  const [kycSuccess, setKycSuccess] = useState(false)
  const [txFilter, setTxFilter] = useState<TxFilter>('ALL')

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: () => api.get<CustomerResponse>('/customers/me'),
    retry: false,
  })

  const accountsQuery = useQuery({
    queryKey: ['accounts'],
    queryFn: () => api.get<AccountResponse[]>('/accounts/my-accounts'),
    enabled: profileQuery.data?.kycStatus === 'APPROVED',
  })

  const loansQuery = useQuery({
    queryKey: ['loans'],
    queryFn: () => api.get<LoanResponse[]>('/loans/my-loans'),
    enabled: profileQuery.data?.kycStatus === 'APPROVED',
    refetchInterval: 10_000,
  })

  const firstAccountId = accountsQuery.data?.[0]?.id

  const transactionsQuery = useQuery({
    queryKey: ['transactions', firstAccountId, txFilter],
    queryFn: () => {
      const params = txFilter !== 'ALL' ? `?type=${txFilter}` : ''
      return api.get<TransactionResponse[]>(`/accounts/${firstAccountId}/transactions${params}`)
    },
    enabled: !!firstAccountId,
  })

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CreateCustomerRequest>({
    resolver: zodResolver(kycSchema),
  })

  const hasProfile = !!profileQuery.data
  const isProfileNotFound = profileQuery.error instanceof ApiError && profileQuery.error.code === 'CUSTOMER_NOT_FOUND'

  const onKycSubmit = async (data: CreateCustomerRequest) => {
    setKycError(null)
    try {
      await api.post('/customers', data)
      setKycSuccess(true)
      profileQuery.refetch()
    } catch (e) {
      setKycError(e instanceof ApiError ? e.message : 'Bir hata oluştu.')
    }
  }

  if (!hasProfile && isProfileNotFound) {
    return (
      <div className="max-w-lg mx-auto animate-slide-up">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">KYC Başvurusu</h1>
          <p className="text-gray-400 text-sm text-center mb-6">Hesabınızı aktive etmek için bilgilerinizi doldurun</p>

          {kycError && (
            <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">{kycError}</div>
          )}
          {kycSuccess && (
            <div className="bg-emerald-50 text-emerald-700 px-4 py-3 rounded-xl mb-4 text-sm">
              Başvurunuz alındı! Onay bekliyor.
            </div>
          )}

          <form onSubmit={handleSubmit(onKycSubmit)} className="space-y-5">
            <div>
              <label className="text-gray-500 text-sm font-medium mb-1 block">Ad</label>
              <input {...register('firstName')} className="input-field" />
              {errors.firstName && <p className="text-red-500 text-xs mt-1.5">{errors.firstName.message}</p>}
            </div>
            <div>
              <label className="text-gray-500 text-sm font-medium mb-1 block">Soyad</label>
              <input {...register('lastName')} className="input-field" />
              {errors.lastName && <p className="text-red-500 text-xs mt-1.5">{errors.lastName.message}</p>}
            </div>
            <div>
              <label className="text-gray-500 text-sm font-medium mb-1 block">TC Kimlik No</label>
              <input {...register('identityNumber')} maxLength={11} className="input-field" />
              {errors.identityNumber && <p className="text-red-500 text-xs mt-1.5">{errors.identityNumber.message}</p>}
            </div>
            <div>
              <label className="text-gray-500 text-sm font-medium mb-1 block">Telefon</label>
              <input {...register('phoneNumber')} maxLength={11} className="input-field" placeholder="05XX XXX XXXX" />
              {errors.phoneNumber && <p className="text-red-500 text-xs mt-1.5">{errors.phoneNumber.message}</p>}
            </div>
            <div>
              <label className="text-gray-500 text-sm font-medium mb-1 block">Aylık Gelir (TRY)</label>
              <input {...register('monthlyIncome')} type="number" step="0.01" className="input-field" />
              {errors.monthlyIncome && <p className="text-red-500 text-xs mt-1.5">{errors.monthlyIncome.message}</p>}
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Gönderiliyor...' : 'Başvuru Yap'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  if (profileQuery.isLoading) {
    return <div className="text-center py-12 text-white/80 animate-pulse">Yükleniyor...</div>
  }

  const transactions = transactionsQuery.data ?? []
  const txLoaded = transactionsQuery.isFetched && !transactionsQuery.isLoading

  return (
    <div className="animate-slide-up grid grid-cols-1 lg:grid-cols-10 gap-8 lg:gap-10 items-start">

      {/* Middle Column — Financial Content */}
      <div className="col-span-1 lg:col-span-7 space-y-6">

        {/* Top Row: 2 Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

          {/* Hesaplarım */}
          <div className="flex flex-col">
            <h2 className="text-white font-bold text-lg mb-2">Hesaplarım</h2>
            {accountsQuery.data && accountsQuery.data.length > 0 ? (
              accountsQuery.data.map(acc => (
                <div key={acc.id} className="bg-white rounded-2xl shadow-xl p-6 flex-1 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-gray-700">Hesap Bakiyesi</h3>
                    <span className="text-xs bg-orange-100 text-orange-600 px-2.5 py-1 rounded-full font-semibold">{acc.currency}</span>
                  </div>
                  <p className="text-3xl font-bold text-gray-900 mb-3">
                    {acc.balance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                    <span className="text-base font-semibold text-gray-400 ml-1.5">TRY</span>
                  </p>
                  <p className="text-xs text-gray-400 font-mono tracking-wide">{acc.iban}</p>
                </div>
              ))
            ) : (
              <div className="bg-white rounded-2xl shadow-xl p-6 flex-1 text-center flex items-center justify-center">
                <p className="text-gray-400 text-sm">Hesap bilgisi yükleniyor...</p>
              </div>
            )}
          </div>

          {/* Kredi Başvuruları */}
          <div className="flex flex-col">
            <h2 className="text-white font-bold text-lg mb-2">Kredi Başvuruları</h2>
            <div className="bg-white rounded-2xl shadow-xl p-6 flex-1 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
              {loansQuery.data && loansQuery.data.length > 0 ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-gray-700">Başvuru Özeti</h3>
                    <span className="text-xs bg-blue-100 text-blue-600 px-2.5 py-1 rounded-full font-semibold">
                      {loansQuery.data.length} başvuru
                    </span>
                  </div>
                  <p className="text-3xl font-bold text-gray-900 mb-3">{loansQuery.data.length}</p>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Onaylı</span>
                      <span className="font-semibold text-emerald-600">
                        {loansQuery.data.filter(l => l.loanStatus === 'APPROVED').length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Beklemede</span>
                      <span className="font-semibold text-amber-600">
                        {loansQuery.data.filter(l => l.loanStatus === 'PENDING' || l.loanStatus === 'AI_REVIEWED').length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Reddedildi</span>
                      <span className="font-semibold text-red-600">
                        {loansQuery.data.filter(l => l.loanStatus === 'REJECTED').length}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-4">
                  <p className="text-gray-400 text-sm">Henüz başvuru yok</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Row: Transactions */}
        {firstAccountId && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-white font-bold text-lg">Son Hesap Hareketleri</h2>
              <div className="flex gap-1.5">
                {(['ALL', 'CREDIT', 'DEBIT'] as TxFilter[]).map(f => (
                  <button
                    key={f}
                    onClick={() => setTxFilter(f)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                      txFilter === f
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                  >
                    {f === 'ALL' ? 'Tümü' : f === 'CREDIT' ? 'Gelen' : 'Giden'}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-6">
              {transactionsQuery.isLoading && (
                <div className="flex items-center justify-center py-12 gap-2">
                  <div className="w-4 h-4 rounded-full bg-gray-300 animate-pulse" />
                  <p className="text-gray-400 text-sm">Yükleniyor...</p>
                </div>
              )}

              {txLoaded && transactions.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-xl text-gray-300 mb-3">
                    {txFilter === 'CREDIT' ? '↓' : txFilter === 'DEBIT' ? '↑' : '↔'}
                  </div>
                  <p className="text-gray-500 text-sm font-medium">
                    {txFilter === 'CREDIT' ? 'Gelen hesap hareketi bulunamadı.' :
                     txFilter === 'DEBIT' ? 'Giden hesap hareketi bulunamadı.' :
                     'Henüz hesap hareketi bulunmuyor.'}
                  </p>
                </div>
              )}

              {transactions.length > 0 && (
                <div className="divide-y divide-gray-50">
                  {transactions.map(tx => (
                    <div key={tx.id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
                      <div className="flex items-center gap-3.5">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-base font-medium ${
                          tx.type === 'CREDIT'
                            ? 'bg-emerald-100 text-emerald-600'
                            : 'bg-red-100 text-red-600'
                        }`}>
                          {tx.type === 'CREDIT' ? '↓' : '↑'}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {tx.description || (tx.type === 'CREDIT' ? 'Gelen Transfer' : 'Giden Transfer')}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {new Date(tx.createdAt).toLocaleDateString('tr-TR', {
                              day: '2-digit', month: 'short', year: 'numeric',
                              hour: '2-digit', minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold ${
                          tx.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-600'
                        }`}>
                          {tx.type === 'CREDIT' ? '+' : '-'}
                          {tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Bakiye: {tx.balanceAfter.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right Column — AI Chatbot */}
      <div className="col-span-1 lg:col-span-3 lg:sticky lg:top-8 lg:self-start">
        <h2 className="text-white font-bold text-lg mb-2 text-center">AI Asistan</h2>
        <VirtualAssistant />
      </div>
    </div>
  )
}
