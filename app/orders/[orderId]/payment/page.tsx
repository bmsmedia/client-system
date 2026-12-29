'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'

export default function AddPayment() {
  const params = useParams()
  const router = useRouter()
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { error } = await supabase.from('payments').insert({
      order_id: params.orderId,
      amount: parseFloat(amount),
      payment_date: date,
    })

    if (!error) {
      router.back()
    } else {
      alert('خطأ في إضافة الدفعة')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <h1 className="text-2xl font-semibold mb-6">إضافة دفعة</h1>
      <form onSubmit={handleSubmit} className="card max-w-md space-y-4">
        <div>
          <label className="block text-sm mb-1">المبلغ</label>
          <input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border"
            required
          />
        </div>
        <div>
          <label className="block text-sm mb-1">تاريخ الدفعة</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-burgundy-700 text-white py-3 rounded-xl"
        >
          {loading ? 'جاري الحفظ...' : 'حفظ الدفعة'}
        </button>
      </form>
    </div>
  )
}
