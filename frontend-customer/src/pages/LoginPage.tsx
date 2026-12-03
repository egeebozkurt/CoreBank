import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api'
import { setAuth, clearAuth, startCustomerDemoAuth } from '../auth'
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
      if (res.role !== 'CUSTOMER') {
        clearAuth()
        setError('Bu uygulama yalnızca müşteriler içindir.')
        return
      }
      setAuth(res.token, res.role)
      navigate('/dashboard')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata oluştu.')
    }
  }

  const handleDemoLogin = () => {
    startCustomerDemoAuth()
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative z-10 p-4 overflow-hidden">
      <div className="auth-blob-1" />
      <div className="auth-blob-2" />
      <div className="auth-blob-3" />
      <div className="auth-blob-4" />

      <div className="auth-card card px-10 py-12 w-full max-w-lg animate-slide-up relative">
        <h1 className="text-3xl font-bold text-orange-700 mb-3 text-center">
          CoreBank
        </h1>
        <p className="text-gray-400 text-center text-base mb-8">İnternet Şubemize Hoş Geldiniz</p>

        <div className="mb-8 p-4 rounded-2xl bg-orange-50 border border-orange-200 text-center space-y-3">
          <p className="text-xs text-orange-800 font-medium">
            Hesap oluşturmadan arayüzü incelemek için Demo Modu'nu kullanabilirsiniz. Veriler tarayıcıda (LocalStorage) örnek olarak saklanır; gerçek banka işlemi yapılmaz.
          </p>
          <button
            type="button"
            onClick={handleDemoLogin}
            className="w-full rounded-full bg-orange-600 text-white font-semibold py-3 px-6 hover:bg-orange-700 transition-all duration-200 shadow-sm"
          >
            Demo Olarak Devam Et (Kayıt Gerektirmez)
          </button>
          <a
            href="https://corebank-staff.netlify.app"
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs text-orange-700 hover:underline font-medium"
          >
            Personel Demo Panelini Aç →
          </a>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl mb-5 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label className="text-gray-500 text-sm font-medium mb-1.5 block">E-posta</label>
            <input {...register('email')} type="email" className="input-field" placeholder="E-posta adresiniz" />
            {errors.email && <p className="text-red-500 text-xs mt-1.5">{errors.email.message}</p>}
          </div>
          <div>
            <label className="text-gray-500 text-sm font-medium mb-1.5 block">Şifre</label>
            <input {...register('password')} type="password" className="input-field" placeholder="Şifreniz" />
            {errors.password && <p className="text-red-500 text-xs mt-1.5">{errors.password.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary text-base py-3.5">
            {isSubmitting ? 'Giriş yapılıyor...' : 'GİRİŞ YAP'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-8">
          Hesabınız yok mu?{' '}
          <Link to="/register" className="text-orange-600 hover:text-orange-800 font-semibold underline underline-offset-2">
            Kayıt olun
          </Link>
        </p>
      </div>
    </div>
  )
}
