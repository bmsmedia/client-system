'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'

export default function NewOrder() {
  const params = useParams()
  const router = useRouter()
  const [details, setDetails] = useState('')
  const [pickupDate, setPickupDate] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [jobType, setJobType] = useState('')
  const [priority, setPriority] = useState('عادي')
  const [progress, setProgress] = useState(0)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase.from('orders').insert({
      client_id: params.id,
      user_id: user.id,
      details,
      pickup_date: pickupDate || null,
      delivery_date: deliveryDate || null,
      total_amount: parseFloat(totalAmount) || 0,
      job_type: jobType,
      priority,
      progress,
      status: 'قيد التنفيذ',
    })

    if (!error) {
      router.push(`/clients/${params.id}`)
    } else {
      alert('خطأ: ' + error.message)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <h1 className="text-3xl font-semibold text-burgundy-900 mb-8">إضافة طلب جديد</h1>

      <form onSubmit={handleSubmit} className="card max-w-2xl space-y-6">
        <div>
          <label className="block text-sm font-medium mb-2">تفاصيل الطلب</label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={4}
            className="w-full px-4 py-3 rounded-xl border border-burgundy-100 focus:outline-none focus:ring-2 focus:ring-burgundy-500"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">موعد الاستلام</label>
            <input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-burgundy-100" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">موعد التسليم</label>
            <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-burgundy-100" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">المبلغ الإجمالي</label>
            <input type="number" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-burgundy-100" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">نسبة الإنجاز (%)</label>
            <input type="number" min="0" max="100" value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="w-full px-4 py-3 rounded-xl border border-burgundy-100" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">نوع الشغل</label>
            <input type="text" value={jobType} onChange={(e) => setJobType(e.target.value)} placeholder="لوجو، سوشيال ميديا..." className="w-full px-4 py-3 rounded-xl border border-burgundy-100" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">الأولوية</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-burgundy-100">
              <option value="عادي">عادي</option>
              <option value="عاجل">عاجل</option>
              <option value="منخفض">منخفض</option>
            </select>
          </div>
        </div>

        <div className="flex gap-4">
          <button type="submit" disabled={loading} className="bg-burgundy-700 text-white px-8 py-3 rounded-xl font-medium">
            {loading ? 'جاري الحفظ...' : 'حفظ الطلب'}
          </button>
          <button type="button" onClick={() => router.back()} className="px-8 py-3 rounded-xl border">إلغاء</button>
        </div>
      </form>
    </div>
  )
}
