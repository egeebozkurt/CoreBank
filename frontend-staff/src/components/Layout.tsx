import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { clearAuth, isDemoMode } from '../auth'
import { resetStaffDemoState } from '../demoApi'
import { NotificationBell } from './NotificationBell'

const navLinks = [
  { to: '/staff/dashboard', label: 'Dashboard' },
  { to: '/staff/kyc', label: 'KYC Onay' },
  { to: '/staff/loans', label: 'Kredi Onay' },
]

export function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const demo = isDemoMode()

  const handleLogout = () => {
    queryClient.clear()
    clearAuth()
    navigate('/login')
  }

  const handleResetDemo = () => {
    resetStaffDemoState()
    queryClient.invalidateQueries()
  }

  return (
    <div className="min-h-screen relative z-10">
      <nav className="sticky top-0 z-40 bg-white w-full shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-1 sm:space-x-2">
              <span className="text-2xl font-bold text-blue-700 tracking-tight mr-6">
                CoreBank <span className="text-blue-400 font-normal text-sm ml-1">Staff</span>
              </span>
              {navLinks.map(link => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`relative px-3 py-1.5 text-sm font-medium transition-all duration-200 group ${
                    location.pathname === link.to
                      ? 'text-blue-600'
                      : 'text-gray-700 hover:text-blue-600'
                  }`}
                >
                  {link.label}
                  <span className={`absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 bg-blue-500 transition-all duration-300 ${
                    location.pathname === link.to ? 'w-full' : 'w-0 group-hover:w-full'
                  }`} />
                </Link>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <NotificationBell />
              <button
                onClick={handleLogout}
                className="border border-blue-500 text-blue-600 rounded-full px-4 py-2 text-sm font-medium hover:bg-blue-500 hover:text-white transition-all duration-300"
              >
                Çıkış Yap
              </button>
            </div>
          </div>
        </div>
      </nav>
      {demo && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <span className="font-semibold">Demo Modu (Örnek Veriler):</span> KYC ve kredi onayları tarayıcınızda (LocalStorage) simüle edilir; gerçek banka işlemi yapılmaz.
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetDemo}
                className="px-3 py-1.5 rounded-lg bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 font-medium text-xs transition"
              >
                Demo Verilerini Sıfırla
              </button>
              <a
                href="https://corebank-customer.netlify.app"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-medium text-xs transition"
              >
                Müşteri Paneli →
              </a>
            </div>
          </div>
        </div>
      )}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}
