'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setMessage('خطأ في تسجيل الدخول: ' + error.message)
    } else {
      setMessage('تم تسجيل الدخول بنجاح')
      window.location.href = '/dashboard'
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-semibold text-burgundy-900 mb-6 text-center">
          تسجيل الدخول
        </h1>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-burgundy-100 focus:outline-none focus:ring-2 focus:ring-burgundy-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">كلمة المرور</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-burgundy-100 focus:outline-none focus:ring-2 focus:ring-burgundy-500"
              required
            />
          </div>
          {message && (
            <p className="text-sm text-center text-burgundy-700">{message}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-burgundy-700 hover:bg-burgundy-900 text-white py-3 rounded-xl font-medium transition"
          >
            {loading ? 'جاري الدخول...' : 'دخول'}
          </button>
        </form>
      </div>
    </div>
  )
}
