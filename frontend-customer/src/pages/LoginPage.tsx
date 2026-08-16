import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api'
import { setAuth, clearAuth } from '../auth'
import type { LoginResponse } from '../types'

const schema = z.object({
  email: z.string().email('Gecerli bir e-posta giriniz.'),
  password: z.string().min(1, 'Sifre gereklidir.'),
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
        setError('Bu uygulama yalnizca musteriler icindir.')
        return
      }
      setAuth(res.token, res.role)
      navigate('/dashboard')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata olustu.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-800 to-primary-600">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-primary-800 mb-2 text-center">CoreBank</h1>
        <p className="text-gray-500 text-center mb-6">Hesabiniza giris yapin</p>

        {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">E-posta</label>
            <input {...register('email')} type="email"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none" />
            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Sifre</label>
            <input {...register('password')} type="password"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none" />
            {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting}
            className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50">
            {isSubmitting ? 'Giris yapiliyor...' : 'Giris Yap'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-4">
          Hesabiniz yok mu? <Link to="/register" className="text-primary-600 hover:underline">Kayit olun</Link>
        </p>
      </div>
    </div>
  )
}
