'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'

export default function EditOrder() {
  const params = useParams()
  const router = useRouter()
  const [details, setDetails] = useState('')
  const [pickupDate, setPickupDate] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [status, setStatus] = useState('قيد التنفيذ')
  const [priority, setPriority] = useState('عادي')
  const [progress, setProgress] = useState(0)
  const [jobType, setJobType] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadOrder()
  }, [])

  const loadOrder = async () => {
    const { data } = await supabase.from('orders').select('*').eq('id', params.orderId).single()
    if (data) {
      setDetails(data.details || '')
      setPickupDate(data.pickup_date || '')
      setDeliveryDate(data.delivery_date || '')
      setTotalAmount(data.total_amount?.toString() || '')
      setStatus(data.status || 'قيد التنفيذ')
      setPriority(data.priority || 'عادي')
      setProgress(data.progress || 0)
      setJobType(data.job_type || '')
    }
    setLoading(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('orders').update({
      details,
      pickup_date: pickupDate || null,
      delivery_date: deliveryDate || null,
      total_amount: parseFloat(totalAmount) || 0,
      status,
      priority,
      progress,
      job_type: jobType,
    }).eq('id', params.orderId)

    if (!error) router.push(`/orders/${params.orderId}`)
    else alert('خطأ في التحديث')
  }

  if (loading) return <div className="p-8">جاري التحميل...</div>

  return (
    <div className="min-h-screen p-6 md:p-8">
      <h1 className="text-3xl font-semibold text-burgundy-900 mb-8">تعديل الطلب</h1>
      <form onSubmit={handleSubmit} className="card max-w-2xl space-y-5">
        <div>
          <label className="block text-sm mb-1">التفاصيل</label>
          <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} className="w-full px-4 py-3 rounded-xl border" />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1">موعد الاستلام</label>
            <input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className="w-full px-4 py-3 rounded-xl border" />
          </div>
          <div>
            <label className="block text-sm mb-1">موعد التسليم</label>
            <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className="w-full px-4 py-3 rounded-xl border" />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1">المبلغ</label>
            <input type="number" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} className="w-full px-4 py-3 rounded-xl border" />
          </div>
          <div>
            <label className="block text-sm mb-1">نسبة الإنجاز %</label>
            <input type="number" min="0" max="100" value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="w-full px-4 py-3 rounded-xl border" />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1">الحالة</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-4 py-3 rounded-xl border">
              <option>جديد</option>
              <option>قيد التنفيذ</option>
              <option>في انتظار العميل</option>
              <option>تم التنفيذ</option>
            </select>
          </div>
          <div>
            <label className="block text-sm mb-1">الأولوية</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full px-4 py-3 rounded-xl border">
              <option>عادي</option>
              <option>عاجل</option>
              <option>منخفض</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm mb-1">نوع الشغل</label>
          <input value={jobType} onChange={(e) => setJobType(e.target.value)} className="w-full px-4 py-3 rounded-xl border" />
        </div>
        <div className="flex gap-4">
          <button type="submit" className="bg-burgundy-700 text-white px-8 py-3 rounded-xl">حفظ التعديلات</button>
          <button type="button" onClick={() => router.back()} className="px-8 py-3 rounded-xl border">إلغاء</button>
        </div>
      </form>
    </div>
  )
}
