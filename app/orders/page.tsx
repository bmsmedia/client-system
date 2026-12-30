'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Eye, Trash2, CreditCard, MessageCircle, Plus, X } from 'lucide-react'

const statusOrder: Record<string, number> = {
  'جاري التصميم': 1,
  'قيد التنفيذ': 2,
  'تم التنفيذ': 3,
  'تم التسليم': 4,
}

const priorityOrder: Record<string, number> = {
  'عاجل': 1,
  'عادي': 2,
  'منخفض': 3,
}

export default function OrdersList() {
  const [orders, setOrders] = useState<any[]>([])
  const [filtered, setFiltered] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('status')
  const [showAdd, setShowAdd] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [paymentOrder, setPaymentOrder] = useState<any>(null)
  const [payAmount, setPayAmount] = useState('')

  // حقول فورم الإضافة
  const [clientName, setClientName] = useState('')
  const [phone, setPhone] = useState('')
  const [details, setDetails] = useState('')
  const [pickupDate, setPickupDate] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [paidNow, setPaidNow] = useState('')
  const [priority, setPriority] = useState('عادي')
  const [status, setStatus] = useState('جاري التصميم')

  useEffect(() => {
    loadOrders()
  }, [])

  const loadOrders = async () => {
    const { data: ordersData } = await supabase
      .from('orders')
      .select('*, clients(name, phone)')
      .order('created_at', { ascending: false })

    if (!ordersData) {
      setLoading(false)
      return
    }

    const withRemaining = await Promise.all(
      ordersData.map(async (order) => {
        const { data: payments } = await supabase
          .from('payments')
          .select('amount')
          .eq('order_id', order.id)
        const paid = payments?.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) || 0
        return { ...order, remaining: (order.total_amount || 0) - paid }
      })
    )

    const sorted = withRemaining.sort((a, b) => {
      const sA = statusOrder[a.status] || 99
      const sB = statusOrder[b.status] || 99
      if (sA !== sB) return sA - sB
      const pA = priorityOrder[a.priority] || 99
      const pB = priorityOrder[b.priority] || 99
      return pA - pB
    })

    setOrders(sorted)
    setFiltered(sorted)
    setLoading(false)
  }

  useEffect(() => {
    let result = [...orders]
    if (search) {
      result = result.filter(o => 
        o.clients?.name?.includes(search) || 
        o.details?.includes(search) ||
        o.clients?.phone?.includes(search)
      )
    }

    if (sortBy === 'date') {
      result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    } else if (sortBy === 'amount') {
      result.sort((a, b) => (b.total_amount || 0) - (a.total_amount || 0))
    } else {
      result.sort((a, b) => {
        const sA = statusOrder[a.status] || 99
        const sB = statusOrder[b.status] || 99
        if (sA !== sB) return sA - sB
        const pA = priorityOrder[a.priority] || 99
        const pB = priorityOrder[b.priority] || 99
        return pA - pB
      })
    }

    setFiltered(result)
  }, [search, orders, sortBy])

  const updateStatus = async (id: string, newStatus: string) => {
    await supabase.from('orders').update({ status: newStatus }).eq('id', id)
    setOrders(orders.map(o => o.id === id ? { ...o, status: newStatus } : o))
  }

  const deleteOrder = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الطلب؟')) return
    await supabase.from('orders').delete().eq('id', id)
    setOrders(orders.filter(o => o.id !== id))
  }

  const getWhatsAppLink = (phone: string) => {
    if (!phone) return '#'
    let clean = phone.replace(/\D/g, '')
    if (clean.startsWith('0')) clean = clean.slice(1)
    return `https://wa.me/966${clean}`
  }

  const saveNewOrder = async () => {
    if (!clientName || !details) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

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
      const { data: newClient } = await supabase
        .from('clients')
        .insert({ name: clientName, phone, user_id: user.id })
        .select('id')
        .single()
      clientId = newClient?.id
    }

    if (!clientId) return

    const { data: order } = await supabase.from('orders').insert({
      client_id: clientId,
      user_id: user.id,
      details,
      pickup_date: pickupDate || null,
      delivery_date: deliveryDate || null,
      total_amount: parseFloat(totalAmount) || 0,
      priority,
      status,
    }).select('id').single()

    if (order && parseFloat(paidNow) > 0) {
      await supabase.from('payments').insert({
        order_id: order.id,
        amount: parseFloat(paidNow),
        payment_date: new Date().toISOString().split('T')[0],
      })
    }

    setShowAdd(false)
    setClientName(''); setPhone(''); setDetails(''); setPickupDate(''); setDeliveryDate(''); setTotalAmount(''); setPaidNow('')
    loadOrders()
  }

  const addPayment = async () => {
    if (!paymentOrder || !payAmount) return
    const amount = parseFloat(payAmount)
    if (isNaN(amount) || amount <= 0) return

    await supabase.from('payments').insert({
      order_id: paymentOrder.id,
      amount,
      payment_date: new Date().toISOString().split('T')[0],
    })
    setPayAmount('')
    setPaymentOrder(null)
    loadOrders()
  }

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-burgundy-900">الطلبات</h1>
          <p className="text-sm text-gray-500 mt-1">إدارة وتتبع جميع الطلبات</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary w-full sm:w-auto text-center flex items-center justify-center gap-2">
          <Plus size={18} />
          إضافة طلب جديد
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث عن عميل أو تفاصيل..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-burgundy-200"
        />
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-4 py-2.5 rounded-xl border border-burgundy-200">
          <option value="status">ترتيب حسب الحالة</option>
          <option value="date">ترتيب حسب التاريخ</option>
          <option value="amount">ترتيب حسب المبلغ</option>
        </select>
      </div>

      {loading ? (
        <p>جاري التحميل...</p>
      ) : orders.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">لا توجد طلبات بعد</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead>
              <tr className="border-b border-burgundy-100 text-gray-500">
                <th className="py-3 px-3 font-medium">اسم العميل</th>
                <th className="py-3 px-3 font-medium">التفاصيل</th>
                <th className="py-3 px-3 font-medium">التسليم</th>
                <th className="py-3 px-3 font-medium">المبلغ</th>
                <th className="py-3 px-3 font-medium">المتبقي</th>
                <th className="py-3 px-3 font-medium">الأولوية</th>
                <th className="py-3 px-3 font-medium">الحالة</th>
                <th className="py-3 px-3 font-medium text-center">واتساب</th>
                <th className="py-3 px-3 font-medium text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => (
                <tr key={order.id} className="border-b border-burgundy-50 hover:bg-burgundy-50/40">
                  <td className="py-4 px-3 font-medium">{order.clients?.name || '-'}</td>
                  <td className="py-4 px-3 max-w-[320px]">{order.details || '-'}</td>
                  <td className="py-4 px-3">{order.delivery_date || '-'}</td>
                  <td className="py-4 px-3">{order.total_amount} ر.س</td>
                  <td className="py-4 px-3 font-medium text-burgundy-700">{order.remaining} ر.س</td>
                  <td className="py-4 px-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      order.priority === 'عاجل' ? 'bg-red-100 text-red-700' :
                      order.priority === 'منخفض' ? 'bg-gray-100 text-gray-600' :
                      'bg-blue-100 text-blue-700'
                    }`}>
                      {order.priority || 'عادي'}
                    </span>
                  </td>
                  <td className="py-4 px-3">
                    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium ${
                      order.status === 'تم التسليم' ? 'bg-green-100 text-green-700' :
                      order.status === 'تم التنفيذ' ? 'bg-emerald-100 text-emerald-700' :
                      order.status === 'قيد التنفيذ' ? 'bg-blue-100 text-blue-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {order.status}
                    </span>
                  </td>
                  <td className="py-4 px-3 text-center">
                    {order.clients?.phone && (
                      <a href={getWhatsAppLink(order.clients.phone)} target="_blank" rel="noopener noreferrer" className="text-green-600 hover:text-green-800 inline-block">
                        <MessageCircle size={18} />
                      </a>
                    )}
                  </td>
                  <td className="py-4 px-3">
                    <div className="flex items-center justify-center gap-3">
                      <button onClick={() => { setPaymentOrder(order); setPayAmount('') }} title="تسجيل دفعة" className="text-emerald-600 hover:text-emerald-800">
                        <CreditCard size={18} />
                      </button>
                      <button onClick={() => setSelectedOrder(order)} title="عرض" className="text-gray-500 hover:text-burgundy-700">
                        <Eye size={18} />
                      </button>
                      <button onClick={() => deleteOrder(order.id)} title="حذف" className="text-gray-500 hover:text-red-600">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowAdd(false)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl font-semibold">إضافة طلب جديد</h2>
              <button onClick={() => setShowAdd(false)}><X size={20} /></button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="اسم العميل *" className="px-4 py-3 rounded-xl border" />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="رقم الجوال" className="px-4 py-3 rounded-xl border" />
              </div>
              <textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="تفاصيل الطلب *" rows={3} className="w-full px-4 py-3 rounded-xl border" />
              <div className="grid grid-cols-2 gap-3">
                <input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className="px-4 py-3 rounded-xl border" />
                <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className="px-4 py-3 rounded-xl border" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input type="number" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} placeholder="المبلغ" className="px-4 py-3 rounded-xl border" />
                <input type="number" value={paidNow} onChange={(e) => setPaidNow(e.target.value)} placeholder="المدفوع" className="px-4 py-3 rounded-xl border" />
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="px-4 py-3 rounded-xl border">
                  <option>عاجل</option>
                  <option>عادي</option>
                  <option>منخفض</option>
                </select>
              </div>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-4 py-3 rounded-xl border">
                <option>جاري التصميم</option>
                <option>قيد التنفيذ</option>
                <option>تم التنفيذ</option>
                <option>تم التسليم</option>
              </select>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={saveNewOrder} className="btn-primary flex-1">حفظ الطلب</button>
              <button onClick={() => setShowAdd(false)} className="px-4 py-3 rounded-xl border flex-1">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setSelectedOrder(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-burgundy-900">{selectedOrder.clients?.name}</h2>
              <button onClick={() => setSelectedOrder(null)} className="text-gray-400 hover:text-gray-600"><X size={22} /></button>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-burgundy-50 rounded-xl p-4">
                  <p className="text-xs text-gray-500 mb-1">المبلغ الإجمالي</p>
                  <p className="text-lg font-semibold">{selectedOrder.total_amount} ر.س</p>
                </div>
                <div className="bg-burgundy-50 rounded-xl p-4">
                  <p className="text-xs text-gray-500 mb-1">المتبقي</p>
                  <p className="text-lg font-semibold text-burgundy-700">{selectedOrder.remaining} ر.س</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-500 mb-1">تفاصيل الطلب</p>
                <p className="text-sm">{selectedOrder.details || '-'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-gray-500 mb-1">الأولوية</p>
                  <p>{selectedOrder.priority || 'عادي'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">الحالة</p>
                  <p>{selectedOrder.status}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">موعد التسليم</p>
                  <p>{selectedOrder.delivery_date || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">موعد الاستلام</p>
                  <p>{selectedOrder.pickup_date || '-'}</p>
                </div>
              </div>
            </div>

            <button onClick={() => setSelectedOrder(null)} className="btn-primary w-full mt-8">إغلاق</button>
          </div>
        </div>
      )}

      {paymentOrder && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setPaymentOrder(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">تسجيل دفعة</h2>
              <button onClick={() => setPaymentOrder(null)}><X size={20} /></button>
            </div>
            <p className="text-sm text-gray-500 mb-4">المتبقي الحالي: {paymentOrder.remaining} ر.س</p>
            <input
              type="number"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              placeholder="أدخل المبلغ"
              className="w-full px-4 py-3 rounded-xl border border-burgundy-200 mb-4"
            />
            <div className="flex gap-3">
              <button onClick={addPayment} className="btn-primary flex-1">حفظ الدفعة</button>
              <button onClick={() => setPaymentOrder(null)} className="px-4 py-3 rounded-xl border flex-1">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
