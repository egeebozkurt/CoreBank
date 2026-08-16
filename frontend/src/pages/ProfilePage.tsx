import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import type { CustomerResponse } from '../types'

export function ProfilePage() {
  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: () => api.get<CustomerResponse>('/customers/me'),
  })

  if (isLoading) return <div className="text-center py-12 text-gray-500">Yukleniyor...</div>
  if (!profile) return <div className="text-center py-12 text-gray-500">Profil bulunamadi.</div>

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Profilim</h1>
      <div className="bg-white rounded-xl shadow p-6 max-w-lg space-y-4">
        <div>
          <span className="text-sm text-gray-500">Ad Soyad</span>
          <p className="text-lg font-medium">{profile.firstName} {profile.lastName}</p>
        </div>
        <div>
          <span className="text-sm text-gray-500">TC Kimlik No</span>
          <p className="text-lg font-medium font-mono">{profile.identityNumber}</p>
        </div>
        <div>
          <span className="text-sm text-gray-500">Telefon</span>
          <p className="text-lg font-medium">{profile.phoneNumber || '-'}</p>
        </div>
        <div>
          <span className="text-sm text-gray-500">Aylik Gelir</span>
          <p className="text-lg font-medium">{profile.monthlyIncome.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY</p>
        </div>
        <div>
          <span className="text-sm text-gray-500">KYC Durumu</span>
          <p>
            <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
              profile.kycStatus === 'APPROVED' ? 'bg-green-100 text-green-800' :
              profile.kycStatus === 'REJECTED' ? 'bg-red-100 text-red-800' :
              'bg-yellow-100 text-yellow-800'
            }`}>
              {profile.kycStatus === 'APPROVED' ? 'Onayli' : profile.kycStatus === 'REJECTED' ? 'Reddedildi' : 'Beklemede'}
            </span>
          </p>
        </div>
      </div>
    </div>
  )
}
