'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function BackupPage() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const exportData = async () => {
    setLoading(true)
    setMessage('')

    const { data: clients, error: cErr } = await supabase.from('clients').select('*')
    const { data: orders, error: oErr } = await supabase.from('orders').select('*')
    const { data: payments, error: pErr } = await supabase.from('payments').select('*')

    if (cErr || oErr || pErr) {
      setMessage('تعذر تجهيز النسخة. حاول مرة أخرى.')
      setLoading(false)
      return
    }

    const backup = {
      exportDate: new Date().toISOString(),
      clients: clients || [],
      orders: orders || [],
      payments: payments || [],
    }

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `backup-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)

    setMessage('تم تنزيل النسخة الاحتياطية')
    setLoading(false)
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <h1 className="text-2xl md:text-3xl font-semibold text-primary-900 mb-6">نسخة احتياطية</h1>
      <div className="card max-w-lg">
        <p className="mb-6 text-gray-600">تنزيل كل بيانات العملاء والطلبات والدفعات في ملف واحد.</p>
        <button onClick={exportData} disabled={loading} className="btn-primary w-full">
          {loading ? 'جاري التجهيز...' : 'تنزيل النسخة الاحتياطية'}
        </button>
        {message && <p className="mt-4 text-sm text-green-700">{message}</p>}
      </div>
    </div>
  )
}
