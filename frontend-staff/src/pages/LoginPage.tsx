import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api'
import { setAuth, clearAuth, startStaffDemoAuth } from '../auth'
import type { LoginResponse } from '../types'

const schema = z.object({
  email: z.string().email('Geçerli bir e-posta giriniz.'),
  password: z.string().min(1, 'Şifre gereklidir.'),
})

type FormData = z.infer<typeof schema>

export function LoginPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setError(null)
    try {
      const res = await api.post<LoginResponse>('/auth/login', data)
      if (res.role !== 'STAFF') {
        clearAuth()
        setError('Bu panel yalnızca banka personeli içindir.')
        return
      }
      setAuth(res.token, res.role)
      navigate('/staff/dashboard')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata oluştu.')
    }
  }

  const handleDemoLogin = () => {
    startStaffDemoAuth()
    navigate('/staff/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative z-10 p-4 overflow-hidden">
      <div className="auth-blob-1" />
      <div className="auth-blob-2" />
      <div className="auth-blob-3" />
      <div className="auth-blob-4" />

      <div className="auth-card card p-8 w-full max-w-md animate-slide-up relative">
        <h1 className="text-3xl font-bold text-blue-700 mb-2 text-center">
          CoreBank
        </h1>
        <p className="text-gray-400 text-center text-sm mb-6">Personel Paneli</p>

        <div className="mb-6 p-4 rounded-2xl bg-blue-50 border border-blue-200 text-center space-y-3">
          <p className="text-xs text-blue-900 font-medium">
            Hesap oluşturmadan personel panelini incelemek için Demo Modu'nu kullanabilirsiniz. Veriler tarayıcıda (LocalStorage) örnek olarak saklanır; gerçek banka işlemi yapılmaz.
          </p>
          <button
            type="button"
            onClick={handleDemoLogin}
            className="w-full rounded-full bg-blue-600 text-white font-semibold py-3 px-6 hover:bg-blue-700 transition-all duration-200 shadow-sm"
          >
            Demo Olarak Devam Et (Kayıt Gerektirmez)
          </button>
          <a
            href="https://corebank-customer.netlify.app"
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs text-blue-700 hover:underline font-medium"
          >
            Müşteri Demo Panelini Aç →
          </a>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="text-gray-500 text-sm font-medium mb-1 block">E-posta</label>
            <input {...register('email')} type="email" className="input-field" />
            {errors.email && <p className="text-red-500 text-xs mt-1.5">{errors.email.message}</p>}
          </div>
          <div>
            <label className="text-gray-500 text-sm font-medium mb-1 block">Şifre</label>
            <input {...register('password')} type="password" className="input-field" />
            {errors.password && <p className="text-red-500 text-xs mt-1.5">{errors.password.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting}
            className="w-full rounded-full bg-gray-900 text-white font-semibold py-3 px-6 hover:bg-gray-800 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none">
            {isSubmitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>
      </div>
    </div>
  )
}
