import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api'

const schema = z.object({
  email: z.string().email('Geçerli bir e-posta giriniz.'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır.'),
})

type FormData = z.infer<typeof schema>

export function RegisterPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setError(null)
    try {
      await api.post('/auth/register', data)
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2000)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Bir hata oluştu.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative z-10 p-4 overflow-hidden">
      <div className="auth-blob-1" />
      <div className="auth-blob-2" />
      <div className="auth-blob-3" />
      <div className="auth-blob-4" />

      <div className="auth-card card p-8 w-full max-w-md animate-slide-up relative">
        <h1 className="text-3xl font-bold text-orange-600 mb-2 text-center">
          CoreBank
        </h1>
        <p className="text-gray-400 text-center text-sm mb-8">Yeni hesap oluşturun</p>

        {error && (
          <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-emerald-50 text-emerald-700 px-4 py-3 rounded-xl mb-4 text-sm">
            Kayıt başarılı! Giriş sayfasına yönlendiriliyorsunuz...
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
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Kayıt yapılıyor...' : 'Kayıt Ol'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-5">
          Zaten hesabınız var mı?{' '}
          <Link to="/login" className="text-orange-500 hover:text-orange-700 font-medium">
            Giriş yapın
          </Link>
        </p>
      </div>
    </div>
  )
}
