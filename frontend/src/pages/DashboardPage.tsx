import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api, ApiError } from '../api'
import type { AccountResponse, CustomerResponse, LoanResponse, CreateCustomerRequest } from '../types'

const kycSchema = z.object({
  firstName: z.string().min(1, 'Ad gereklidir.'),
  lastName: z.string().min(1, 'Soyad gereklidir.'),
  identityNumber: z.string().length(11, 'TC Kimlik No 11 haneli olmalidir.'),
  phoneNumber: z.string().optional(),
  monthlyIncome: z.coerce.number().min(0, 'Gelir 0 veya daha fazla olmalidir.'),
})

export function DashboardPage() {
  const [kycError, setKycError] = useState<string | null>(null)
  const [kycSuccess, setKycSuccess] = useState(false)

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
      setKycError(e instanceof ApiError ? e.message : 'Bir hata olustu.')
    }
  }

  if (!hasProfile && isProfileNotFound) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-800 mb-6">KYC Basvurusu</h1>
        {kycError && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4">{kycError}</div>}
        {kycSuccess && <div className="bg-green-50 text-green-700 px-4 py-3 rounded-lg mb-4">Basvurunuz alindi! Onay bekliyor.</div>}

        <form onSubmit={handleSubmit(onKycSubmit)} className="bg-white rounded-xl shadow p-6 space-y-4 max-w-lg">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ad</label>
            <input {...register('firstName')} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
            {errors.firstName && <p className="text-red-500 text-sm mt-1">{errors.firstName.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Soyad</label>
            <input {...register('lastName')} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
            {errors.lastName && <p className="text-red-500 text-sm mt-1">{errors.lastName.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">TC Kimlik No</label>
            <input {...register('identityNumber')} maxLength={11} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
            {errors.identityNumber && <p className="text-red-500 text-sm mt-1">{errors.identityNumber.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
            <input {...register('phoneNumber')} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Aylik Gelir (TRY)</label>
            <input {...register('monthlyIncome')} type="number" step="0.01" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
            {errors.monthlyIncome && <p className="text-red-500 text-sm mt-1">{errors.monthlyIncome.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting}
            className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50">
            {isSubmitting ? 'Gonderiliyor...' : 'Basvuru Yap'}
          </button>
        </form>
      </div>
    )
  }

  if (profileQuery.isLoading) {
    return <div className="text-center py-12 text-gray-500">Yukleniyor...</div>
  }

  const profile = profileQuery.data
  const kycStatus = profile?.kycStatus

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-sm font-medium text-gray-500 mb-1">KYC Durumu</h2>
          <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
            kycStatus === 'APPROVED' ? 'bg-green-100 text-green-800' :
            kycStatus === 'REJECTED' ? 'bg-red-100 text-red-800' :
            'bg-yellow-100 text-yellow-800'
          }`}>
            {kycStatus === 'APPROVED' ? 'Onayli' : kycStatus === 'REJECTED' ? 'Reddedildi' : 'Beklemede'}
          </span>
        </div>

        {accountsQuery.data?.map(acc => (
          <div key={acc.id} className="bg-white rounded-xl shadow p-6">
            <h2 className="text-sm font-medium text-gray-500 mb-1">Hesap Bakiyesi</h2>
            <p className="text-3xl font-bold text-primary-800">{acc.balance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {acc.currency}</p>
            <p className="text-xs text-gray-400 mt-2 font-mono">{acc.iban}</p>
          </div>
        ))}

        {loansQuery.data && loansQuery.data.length > 0 && (
          <div className="bg-white rounded-xl shadow p-6">
            <h2 className="text-sm font-medium text-gray-500 mb-1">Kredi Basvurulari</h2>
            <p className="text-3xl font-bold text-primary-800">{loansQuery.data.length}</p>
            <p className="text-xs text-gray-400 mt-2">
              {loansQuery.data.filter(l => l.loanStatus === 'APPROVED').length} onayli,{' '}
              {loansQuery.data.filter(l => l.loanStatus === 'PENDING' || l.loanStatus === 'AI_REVIEWED').length} beklemede
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
