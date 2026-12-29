'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function NewOrderFull() {
  const router = useRouter()
  const [clientName, setClientName] = useState('')
  const [phone, setPhone] = useState('')
  const [details, setDetails] = useState('')
  const [pickupDate, setPickupDate] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [paidNow, setPaidNow] = useState('')
  const [jobType, setJobType] = useState('')
  const [priority, setPriority] = useState('عادي')
  const [progress, setProgress] = useState(0)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      alert('سجل دخول أولاً')
      setLoading(false)
      return
    }

    // إنشاء أو إيجاد العميل
    let clientId
    const { data: existing } = await supabase
      .from('clients')
      .select('id')
      .eq('name', clientName)
      .eq('user_id', user.id)
      .maybeSingle()

    if (existing) {
      clientId = existing.id
    } else {
      const { data: newClient, error: clientError } = await supabase
        .from('clients')
        .insert({ name: clientName, phone, notes, user_id: user.id })
        .select('id')
        .single()
      if (clientError || !newClient) {
        alert('خطأ في إنشاء العميل')
        setLoading(false)
        return
      }
      clientId = newClient.id
    }

    // إنشاء الطلب
    const { data: order, error: orderError } = await supabase.from('orders').insert({
      client_id: clientId,
      user_id: user.id,
      details,
      pickup_date: pickupDate || null,
      delivery_date: deliveryDate || null,
      total_amount: parseFloat(totalAmount) || 0,
      job_type: jobType,
      priority,
      progress,
      status: 'قيد التنفيذ',
    }).select('id').single()

    if (orderError || !order) {
      alert('خطأ في حفظ الطلب')
      setLoading(false)
      return
    }

    // إضافة الدفعة الأولى لو فيه مبلغ
    const paid = parseFloat(paidNow) || 0
    if (paid > 0) {
      await supabase.from('payments').insert({
        order_id: order.id,
        amount: paid,
        payment_date: new Date().toISOString().split('T')[0],
      })
    }

    router.push('/dashboard')
    setLoading(false)
  }

  const remaining = (parseFloat(totalAmount) || 0) - (parseFloat(paidNow) || 0)

  return (
    <div className="min-h-screen p-6 md:p-8">
      <h1 className="text-3xl font-semibold text-burgundy-900 mb-8">إضافة طلب جديد</h1>

      <form onSubmit={handleSubmit} className="card max-w-3xl space-y-6">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">اسم العميل *</label>
            <input value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full px-4 py-3 rounded-xl border" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">رقم الجوال</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-3 rounded-xl border" placeholder="05xxxxxxxx" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">تفاصيل الطلب *</label>
          <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} className="w-full px-4 py-3 rounded-xl border" required />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">موعد الاستلام</label>
            <input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className="w-full px-4 py-3 rounded-xl border" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">موعد التسليم</label>
            <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className="w-full px-4 py-3 rounded-xl border" />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">المبلغ الإجمالي</label>
            <input type="number" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} className="w-full px-4 py-3 rounded-xl border" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">المدفوع الآن</label>
            <input type="number" value={paidNow} onChange={(e) => setPaidNow(e.target.value)} className="w-full px-4 py-3 rounded-xl border" placeholder="0" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">المتبقي</label>
            <input type="text" value={remaining >= 0 ? remaining : 0} readOnly className="w-full px-4 py-3 rounded-xl border bg-gray-50" />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">نسبة الإنجاز %</label>
            <input type="number" min="0" max="100" value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="w-full px-4 py-3 rounded-xl border" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">الأولوية</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full px-4 py-3 rounded-xl border">
              <option>عادي</option>
              <option>عاجل</option>
              <option>منخفض</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">نوع الشغل</label>
            <input value={jobType} onChange={(e) => setJobType(e.target.value)} placeholder="لوجو، سوشيال..." className="w-full px-4 py-3 rounded-xl border" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">ملاحظات إضافية</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full px-4 py-3 rounded-xl border" />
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
