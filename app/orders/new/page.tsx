'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import ClientFields from '@/components/ClientFields'
import { ClientRow, isSaudiMobile, phoneOwner } from '@/lib/phone'

export default function NewOrderFull() {
  const router = useRouter()
  const [clientName, setClientName] = useState('')
  const [phone, setPhone] = useState('')
  const [details, setDetails] = useState('')
  const [pickupDate, setPickupDate] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [paidNow, setPaidNow] = useState('')
  const [priority, setPriority] = useState('عادي')
  const [status, setStatus] = useState('جاري التصميم')
  const [loading, setLoading] = useState(false)
  const [clients, setClients] = useState<ClientRow[]>([])

  useEffect(() => {
    supabase.from('clients').select('id, name, phone').order('name').then(({ data }) => {
      setClients(data || [])
    })
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      alert('سجل دخول أولاً')
      setLoading(false)
      return
    }

    if (phone && !isSaudiMobile(phone)) {
      alert('رقم الجوال السعودي 10 أرقام ويبدأ بـ 05')
      setLoading(false)
      return
    }
    const owner = phone ? phoneOwner(clients, phone, clientName) : null
    if (owner) {
      alert(`هذا الرقم مسجل باسم ${owner.name}. استخدم نفس الاسم أو رقمًا آخر.`)
      setLoading(false)
      return
    }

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
        .insert({ name: clientName, phone, user_id: user.id })
        .select('id')
        .single()
      if (clientError || !newClient) {
        alert('خطأ في إنشاء العميل')
        setLoading(false)
        return
      }
      clientId = newClient.id
    }

    const { data: order, error: orderError } = await supabase.from('orders').insert({
      client_id: clientId,
      user_id: user.id,
      details,
      pickup_date: pickupDate || null,
      delivery_date: deliveryDate || null,
      total_amount: parseFloat(totalAmount) || 0,
      priority,
      status,
    }).select('id').single()

    if (orderError || !order) {
      alert('خطأ في حفظ الطلب')
      setLoading(false)
      return
    }

    const paid = parseFloat(paidNow) || 0
    if (paid > 0) {
      await supabase.from('payments').insert({
        order_id: order.id,
        amount: paid,
        payment_date: new Date().toISOString().split('T')[0],
      })
    }

    router.push('/orders')
    setLoading(false)
  }

  const remaining = (parseFloat(totalAmount) || 0) - (parseFloat(paidNow) || 0)

  return (
    <div className="min-h-screen p-4 md:p-8">
      <h1 className="text-2xl md:text-3xl font-semibold text-primary-900 mb-8">إضافة طلب جديد</h1>

      <form onSubmit={handleSubmit} className="card w-full space-y-6">
        <ClientFields
          name={clientName}
          phone={phone}
          clients={clients}
          onName={setClientName}
          onPhone={setPhone}
        />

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

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">الأولوية</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full px-4 py-3 rounded-xl border">
              <option>عاجل</option>
              <option>عادي</option>
              <option>منخفض</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">حالة الطلب</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-4 py-3 rounded-xl border">
              <option>جاري التصميم</option>
              <option>قيد التنفيذ</option>
              <option>تم التنفيذ</option>
              <option>تم التسليم</option>
            </select>
          </div>
        </div>

        <div className="flex gap-4 mt-6">
          <button type="submit" disabled={loading} className="btn-primary flex-1">
            {loading ? 'جاري الحفظ...' : 'حفظ الطلب'}
          </button>
          <button type="button" onClick={() => router.back()} className="px-6 py-3 rounded-xl border flex-1">إلغاء</button>
        </div>
      </form>
    </div>
  )
}
