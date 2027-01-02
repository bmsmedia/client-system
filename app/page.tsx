'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { rememberEnabled, setRememberEnabled, syncSecureSession, wipeLegacyPassword } from '@/lib/remember'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [booting, setBooting] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    const openSaved = async () => {
      wipeLegacyPassword()
      setRemember(rememberEnabled())
      const { data } = await supabase.auth.getSession()
      if (cancelled) return
      if (data.session) {
        syncSecureSession()
        window.location.replace('/dashboard')
        return
      }
      setBooting(false)
    }
    openSaved()
    return () => {
      cancelled = true
    }
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setRememberEnabled(remember)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setMessage('خطأ في تسجيل الدخول: ' + error.message)
      setLoading(false)
      return
    }

    syncSecureSession()
    window.location.href = '/dashboard'
  }

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#070b14]">
        <img src="/logo-white.png" alt="نظام العملاء" className="h-16 w-auto max-w-[220px] object-contain" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <div className="card w-full max-w-md">
        <img src="/logo-color.png" alt="نظام العملاء" className="h-16 w-auto max-w-[220px] mx-auto object-contain mb-5" />
        <h1 className="text-2xl font-semibold text-primary-900 mb-6 text-center">
          تسجيل الدخول
        </h1>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">كلمة المرور</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4"
            />
            حفظ الجلسة على هذا الجهاز
          </label>
          {message && (
            <p className="text-sm text-center text-red-600">{message}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-700 hover:bg-primary-800 text-white py-3 rounded-xl font-medium transition disabled:opacity-60"
          >
            {loading ? 'جاري الدخول...' : 'دخول'}
          </button>
        </form>
      </div>
    </div>
  )
}
