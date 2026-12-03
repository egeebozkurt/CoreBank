import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { clearAuth, isDemoMode } from '../auth'
import { resetCustomerDemoState } from '../demoApi'
import { NotificationBell } from './NotificationBell'

const navLinks = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/profile', label: 'Profil' },
  { to: '/transfer', label: 'Transfer' },
  { to: '/loans', label: 'Krediler' },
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
    resetCustomerDemoState()
    queryClient.invalidateQueries()
  }

  return (
    <div className="min-h-screen p-6 lg:p-8">
      {demo && (
        <div className="max-w-[1600px] mx-auto mb-4 bg-orange-50 border border-orange-200 text-orange-900 rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div>
            <span className="font-semibold">Demo Modu (Örnek Veriler):</span> Tüm işlemler tarayıcınızda (LocalStorage) simüle edilir; gerçek banka işlemi yapılmaz.
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleResetDemo}
              className="px-3 py-1.5 rounded-lg bg-white border border-orange-300 text-orange-800 hover:bg-orange-100 font-medium text-xs transition"
            >
              Demo Verilerini Sıfırla
            </button>
            <a
              href="https://corebank-staff.netlify.app"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-orange-600 text-white hover:bg-orange-700 font-medium text-xs transition"
            >
              Personel Paneli →
            </a>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 max-w-[1600px] mx-auto">

        {/* Left Sidebar */}
        <aside className="col-span-12 lg:col-span-2 space-y-4 lg:sticky lg:top-8 lg:self-start">
          {/* Logo Card */}
          <div className="bg-white rounded-2xl shadow-xl px-5 py-3 text-center flex items-center justify-center h-[52px]">
            <span className="text-orange-600 font-bold text-2xl tracking-tight">CoreBank</span>
          </div>

          {/* Menu Card */}
          <nav className="bg-white rounded-2xl shadow-xl p-4 flex flex-col space-y-2">
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                className={`w-full text-left py-3 px-4 rounded-xl font-medium transition-all duration-200 block ${
                  location.pathname === link.to
                    ? 'bg-orange-50 text-orange-600 font-semibold border-l-4 border-orange-500 shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-4 mt-auto border-t border-gray-100">
              <button
                onClick={handleLogout}
                className="w-full text-left py-3 px-4 rounded-xl font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition-all duration-200"
              >
                Çıkış Yap
              </button>
            </div>
          </nav>
        </aside>

        {/* Main Content Area */}
        <div className="col-span-12 lg:col-span-10 space-y-6">
          {/* Notifications */}
          <div className="flex items-center justify-end h-[52px]">
            <NotificationBell />
          </div>

          {/* Page Content */}
          {children}
        </div>

      </div>
    </div>
  )
}
