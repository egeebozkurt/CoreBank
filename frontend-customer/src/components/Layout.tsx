import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { clearAuth } from '../auth'

export function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const handleLogout = () => {
    queryClient.clear()
    clearAuth()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-primary-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-8">
              <span className="text-xl font-bold tracking-wide">CoreBank</span>
              <Link to="/dashboard" className="hover:text-primary-200 transition">Dashboard</Link>
              <Link to="/profile" className="hover:text-primary-200 transition">Profil</Link>
              <Link to="/transfer" className="hover:text-primary-200 transition">Transfer</Link>
              <Link to="/loans" className="hover:text-primary-200 transition">Krediler</Link>
            </div>
            <button
              onClick={handleLogout}
              className="bg-primary-600 hover:bg-primary-500 px-4 py-2 rounded transition"
            >
              Cikis Yap
            </button>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}
