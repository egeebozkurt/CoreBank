import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import type { CustomerResponse } from '../types'

export function ProfilePage() {
  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: () => api.get<CustomerResponse>('/customers/me'),
  })

  if (isLoading) return <div className="text-center py-12 text-white/80 animate-pulse">Yükleniyor...</div>
  if (!profile) return <div className="text-center py-12 text-white/70">Profil bulunamadı.</div>

  return (
    <div className="animate-slide-up max-w-lg mx-auto">
      <div className="card p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6 text-center">Profilim</h1>

        <div className="space-y-5">
          <div className="text-center">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Ad Soyad</span>
            <p className="text-lg font-semibold text-gray-900 mt-0.5">{profile.firstName} {profile.lastName}</p>
          </div>
          <div className="border-t border-gray-100" />
          <div className="text-center">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">TC Kimlik No</span>
            <p className="text-lg font-semibold font-mono text-gray-900 mt-0.5">{profile.identityNumber}</p>
          </div>
          <div className="border-t border-gray-100" />
          <div className="text-center">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Telefon</span>
            <p className="text-lg font-semibold text-gray-900 mt-0.5">{profile.phoneNumber || '-'}</p>
          </div>
          <div className="border-t border-gray-100" />
          <div className="text-center">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Aylık Gelir</span>
            <p className="text-lg font-semibold text-gray-900 mt-0.5">
              {profile.monthlyIncome.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY
            </p>
          </div>
          <div className="border-t border-gray-100" />
          <div className="text-center">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">KYC Durumu</span>
            <p className="mt-1">
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                profile.kycStatus === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' :
                profile.kycStatus === 'REJECTED' ? 'bg-red-100 text-red-700' :
                'bg-amber-100 text-amber-700'
              }`}>
                {profile.kycStatus === 'APPROVED' ? 'Onaylı' : profile.kycStatus === 'REJECTED' ? 'Reddedildi' : 'Beklemede'}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
