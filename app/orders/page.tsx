'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import { Eye, Trash2, CreditCard, MessageCircle, Plus, X, Pencil } from 'lucide-react'
import ClientFields from '@/components/ClientFields'
import { ClientRow, isSaudiMobile, phoneOwner } from '@/lib/phone'

const STATUSES = ['جاري التصميم', 'قيد التنفيذ', 'تم التنفيذ', 'تم التسليم']
const PRIORITIES = ['عاجل', 'عادي', 'منخفض']

function orderRowStyle(order: { status?: string; priority?: string }) {
  const delivered = order.status === 'تم التسليم'
  const urgent = order.priority === 'عاجل'
  if (delivered && urgent) return { backgroundColor: '#dcfce7', boxShadow: 'inset -5px 0 0 #dc2626' }
  if (delivered) return { backgroundColor: '#dcfce7' }
  if (urgent) return { backgroundColor: '#fee2e2' }
  return { backgroundColor: '#ffffff' }
}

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

const emptyForm = {
  clientName: '',
  phone: '',
  details: '',
  deliveryDate: '',
  totalAmount: '',
  paidNow: '',
  priority: 'عادي',
  status: 'جاري التصميم',
}

function todayRiyadh() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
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
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [clients, setClients] = useState<ClientRow[]>([])
  const [onlyUrgent, setOnlyUrgent] = useState(false)
  const [onlyBalance, setOnlyBalance] = useState(false)
  const [onlyOpen, setOnlyOpen] = useState(false)
  const [hideDelivered, setHideDelivered] = useState(false)

  useEffect(() => {
    const start = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        window.location.replace('/')
        return
      }
      loadOrders()
      loadClients()
    }
    start()
  }, [])

  const loadClients = async () => {
    const { data } = await supabase.from('clients').select('id, name, phone').order('name')
    setClients(data || [])
  }

  const checkPhone = (phone: string, name: string, ignoreId?: string) => {
    if (!phone) return true
    if (!isSaudiMobile(phone)) {
      alert('رقم الجوال السعودي 10 أرقام ويبدأ بـ 05')
      return false
    }
    const owner = phoneOwner(clients, phone, name, ignoreId)
    if (owner) {
      alert(`هذا الرقم مسجل باسم ${owner.name}. استخدم نفس الاسم أو رقمًا آخر.`)
      return false
    }
    return true
  }

  const loadOrders = async () => {
    const { data: ordersData, error } = await supabase
      .from('orders')
      .select('*, clients(id, name, phone)')
      .order('created_at', { ascending: false })

    if (error || !ordersData) {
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
        return { ...order, remaining: (Number(order.total_amount) || 0) - paid, paid }
      })
    )

    setOrders(withRemaining)
    setLoading(false)
  }

  useEffect(() => {
    let result = [...orders]
    const q = search.trim()
    if (q) {
      result = result.filter(o =>
        (o.clients?.name || '').includes(q) ||
        (o.details || '').includes(q) ||
        (o.clients?.phone || '').includes(q)
      )
    }

    if (onlyUrgent) result = result.filter(o => o.priority === 'عاجل')
    if (onlyBalance) result = result.filter(o => Number(o.remaining) > 0)
    if (onlyOpen || hideDelivered) result = result.filter(o => o.status !== 'تم التسليم')

    result.sort((a, b) => {
      if (sortBy === 'date') {
        const da = a.delivery_date || a.created_at || ''
        const db = b.delivery_date || b.created_at || ''
        return String(db).localeCompare(String(da))
      }
      if (sortBy === 'amount') {
        return (Number(b.total_amount) || 0) - (Number(a.total_amount) || 0)
      }
      const sA = statusOrder[a.status] || 99
      const sB = statusOrder[b.status] || 99
      if (sA !== sB) return sA - sB
      const pA = priorityOrder[a.priority] || 99
      const pB = priorityOrder[b.priority] || 99
      return pA - pB
    })

    setFiltered(result)
  }, [search, orders, sortBy, onlyUrgent, onlyBalance, onlyOpen, hideDelivered])

  const updateStatus = async (id: string, newStatus: string) => {
    const prev = orders
    setOrders(orders.map(o => o.id === id ? { ...o, status: newStatus } : o))
    const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', id)
    if (error) {
      setOrders(prev)
      alert('تعذر تغيير الحالة')
    }
  }

  const updatePriority = async (id: string, newPriority: string) => {
    const prev = orders
    setOrders(orders.map(o => o.id === id ? { ...o, priority: newPriority } : o))
    const { error } = await supabase.from('orders').update({ priority: newPriority }).eq('id', id)
    if (error) {
      setOrders(prev)
      alert('تعذر تغيير الأولوية')
    }
  }

  const deleteOrder = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الطلب؟ سيُحذف من السجل ولن يظهر في الإكسل.')) return
    const { error: payError } = await supabase.from('payments').delete().eq('order_id', id)
    if (payError) {
      alert('تعذر حذف دفعات الطلب، لذلك بقي الطلب في السجل')
      return
    }
    const { data, error } = await supabase.from('orders').delete().eq('id', id).select('id')
    if (error || !data?.length) {
      alert('تعذر حذف الطلب من السجل')
      return
    }
    setOrders(orders.filter(o => o.id !== id))
  }

  const getWhatsAppLink = (order: { clients?: { phone?: string }; details?: string; delivery_date?: string; remaining?: number }) => {
    const phone = order.clients?.phone
    if (!phone) return '#'
    let clean = phone.replace(/\D/g, '')
    if (clean.startsWith('0')) clean = clean.slice(1)
    if (!clean.startsWith('966')) clean = `966${clean}`
    const text = [
      'السلام عليكم',
      `الطلب: ${order.details || '-'}`,
      `موعد التسليم: ${order.delivery_date || 'غير محدد'}`,
      `المتبقي: ${order.remaining ?? 0} ر.س`,
    ].join('\n')
    return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`
  }

  const deliveryHint = (order: { delivery_date?: string; status?: string }) => {
    if (!order.delivery_date || order.status === 'تم التسليم') return ''
    const today = todayRiyadh()
    if (order.delivery_date < today) return 'متأخر'
    if (order.delivery_date === today) return 'اليوم'
    return ''
  }

  const saveNewOrder = async () => {
    if (!form.clientName.trim() || !form.details.trim()) {
      alert('اسم العميل وتفاصيل الطلب مطلوبان')
      return
    }
    if (!checkPhone(form.phone, form.clientName)) return
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setSaving(false)
      window.location.replace('/')
      return
    }

    let clientId: string | undefined
    const { data: existing } = await supabase
      .from('clients')
      .select('id')
      .eq('name', form.clientName.trim())
      .eq('user_id', user.id)
      .maybeSingle()

    if (existing) {
      clientId = existing.id
      if (form.phone) {
        await supabase.from('clients').update({ phone: form.phone }).eq('id', clientId)
      }
    } else {
      const { data: newClient, error: clientError } = await supabase
        .from('clients')
        .insert({ name: form.clientName.trim(), phone: form.phone, user_id: user.id })
        .select('id')
        .single()
      if (clientError || !newClient) {
        alert('خطأ في حفظ العميل')
        setSaving(false)
        return
      }
      clientId = newClient.id
    }

    const { data: order, error: orderError } = await supabase.from('orders').insert({
      client_id: clientId,
      user_id: user.id,
      details: form.details,
      pickup_date: todayRiyadh(),
      delivery_date: form.deliveryDate || null,
      total_amount: parseFloat(form.totalAmount) || 0,
      priority: form.priority,
      status: form.status,
    }).select('id').single()

    if (orderError || !order) {
      alert('خطأ في حفظ الطلب')
      setSaving(false)
      return
    }

    const paid = parseFloat(form.paidNow) || 0
    if (paid > 0) {
      await supabase.from('payments').insert({
        order_id: order.id,
        amount: paid,
        payment_date: new Date().toISOString().split('T')[0],
      })
    }

    setShowAdd(false)
    setForm(emptyForm)
    setSaving(false)
    loadOrders()
    loadClients()
  }

  const openEdit = (order: any) => {
    setEditing({
      id: order.id,
      clientId: order.client_id || order.clients?.id,
      clientName: order.clients?.name || '',
      phone: order.clients?.phone || '',
      details: order.details || '',
      deliveryDate: order.delivery_date || '',
      totalAmount: order.total_amount ?? '',
      priority: order.priority || 'عادي',
      status: order.status || 'جاري التصميم',
    })
  }

  const saveEdit = async () => {
    if (!editing) return
    if (!checkPhone(editing.phone, editing.clientName, editing.clientId)) return
    setSaving(true)
    const { error } = await supabase.from('orders').update({
      details: editing.details,
      delivery_date: editing.deliveryDate || null,
      total_amount: parseFloat(editing.totalAmount) || 0,
      priority: editing.priority,
      status: editing.status,
    }).eq('id', editing.id)

    if (editing.clientId) {
      const { error: clientError } = await supabase.from('clients').update({
        name: editing.clientName,
        phone: editing.phone,
      }).eq('id', editing.clientId)
      if (clientError) {
        setSaving(false)
        alert('تعذر حفظ بيانات العميل')
        return
      }
    }

    setSaving(false)
    if (error) {
      alert('تعذر حفظ التعديل')
      return
    }
    setEditing(null)
    loadOrders()
    loadClients()
  }

  const addPayment = async () => {
    if (!paymentOrder || !payAmount) return
    const amount = parseFloat(payAmount)
    if (isNaN(amount) || amount <= 0) {
      alert('أدخل مبلغاً صحيحاً')
      return
    }
    const { error } = await supabase.from('payments').insert({
      order_id: paymentOrder.id,
      amount,
      payment_date: new Date().toISOString().split('T')[0],
    })
    if (error) {
      alert('تعذر تسجيل الدفعة')
      return
    }
    setPayAmount('')
    setPaymentOrder(null)
    loadOrders()
  }

  const field = (key: keyof typeof emptyForm, value: string) => setForm((prev) => ({ ...prev, [key]: value }))

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-primary-900">الطلبات</h1>
          <p className="text-sm text-gray-500 mt-1">إدارة وتتبع جميع الطلبات</p>
        </div>
        <button onClick={() => { setForm(emptyForm); setShowAdd(true) }} style={{ backgroundColor: '#1d4ed8', color: '#ffffff' }} className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-medium">
          <Plus size={18} />
          إضافة طلب جديد
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4 sm:flex sm:flex-wrap">
        <FilterChip on={onlyUrgent} onClick={() => setOnlyUrgent((v) => !v)} label="عاجل" />
        <FilterChip on={onlyBalance} onClick={() => setOnlyBalance((v) => !v)} label="عليه مبلغ" />
        <FilterChip on={onlyOpen} onClick={() => setOnlyOpen((v) => !v)} label="لم يُسلّم" />
        <FilterChip on={hideDelivered} onClick={() => setHideDelivered((v) => !v)} label={hideDelivered ? 'إظهار المسلّم' : 'إخفاء المسلّم'} />
      </div>
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث عن عميل أو تفاصيل أو جوال..."
          className="flex-1 px-4 py-2.5 rounded-xl"
        />
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-4 py-2.5 rounded-xl">
          <option value="status">ترتيب حسب الحالة</option>
          <option value="date">ترتيب حسب التاريخ</option>
          <option value="amount">ترتيب حسب المبلغ</option>
        </select>
      </div>

      {loading ? (
        <p>جاري التحميل...</p>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">لا توجد طلبات</div>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full text-sm text-right min-w-[980px]">
            <thead>
              <tr className="border-b border-gray-100 text-gray-500">
                <th className="py-3 px-3 font-medium">اسم العميل</th>
                <th className="py-3 px-3 font-medium">التفاصيل</th>
                <th className="py-3 px-3 font-medium">موعد التسليم</th>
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
                <tr key={order.id} className="border-b border-white/60" style={orderRowStyle(order)}>
                  <td className="py-4 px-3 font-medium whitespace-nowrap">{order.clients?.name || '-'}</td>
                  <td className="py-4 px-3 min-w-[220px]">{order.details || '-'}</td>
                  <td className="py-4 px-3 whitespace-nowrap">
                    <div>{order.delivery_date || '-'}</div>
                    {deliveryHint(order) && (
                      <span
                        className="inline-block mt-1 text-xs font-medium px-2 py-0.5 rounded-full"
                        style={deliveryHint(order) === 'متأخر'
                          ? { backgroundColor: '#fee2e2', color: '#b91c1c' }
                          : { backgroundColor: '#fef3c7', color: '#92400e' }}
                      >
                        {deliveryHint(order)}
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-3 whitespace-nowrap">{order.total_amount} ر.س</td>
                  <td className="py-4 px-3 font-medium text-primary-700 whitespace-nowrap">{order.remaining} ر.س</td>
                  <td className="py-4 px-3">
                    <select
                      value={order.priority || 'عادي'}
                      onChange={(e) => updatePriority(order.id, e.target.value)}
                      style={{ backgroundColor: '#ffffff', color: '#121d31', border: '1px solid #cbd5e1' }}
                      className="text-xs px-2 py-1.5 rounded-lg cursor-pointer"
                    >
                      {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                    </select>
                  </td>
                  <td className="py-4 px-3">
                    <select
                      value={order.status || 'جاري التصميم'}
                      onChange={(e) => updateStatus(order.id, e.target.value)}
                      style={{ backgroundColor: '#ffffff', color: '#121d31', border: '1px solid #cbd5e1' }}
                      className="text-xs px-2 py-1.5 rounded-lg cursor-pointer"
                    >
                      {STATUSES.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="py-4 px-3 text-center">
                    {order.clients?.phone ? (
                      <a href={getWhatsAppLink(order)} target="_blank" rel="noopener noreferrer" className="text-green-600 hover:text-green-800 inline-block" title="رسالة واتساب جاهزة">
                        <MessageCircle size={18} />
                      </a>
                    ) : <span className="text-gray-300">-</span>}
                  </td>
                  <td className="py-4 px-3">
                    <div className="flex items-center justify-center gap-3">
                      <button onClick={() => { setPaymentOrder(order); setPayAmount('') }} title="تسجيل دفعة" className="text-emerald-600 hover:text-emerald-800">
                        <CreditCard size={18} />
                      </button>
                      <button onClick={() => setSelectedOrder(order)} title="عرض" className="text-gray-500 hover:text-primary-700">
                        <Eye size={18} />
                      </button>
                      <button onClick={() => openEdit(order)} title="تعديل" style={{ color: '#1d4ed8' }} className="inline-flex items-center gap-1 font-medium">
                        <Pencil size={18} />
                        تعديل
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
        <Modal title="إضافة طلب جديد" onClose={() => setShowAdd(false)}>
          <div className="space-y-4">
            <ClientFields
              name={form.clientName}
              phone={form.phone}
              clients={clients}
              onName={(value) => field('clientName', value)}
              onPhone={(value) => field('phone', value)}
            />
            <Labeled label="تفاصيل الطلب *">
              <textarea value={form.details} onChange={(e) => field('details', e.target.value)} rows={3} className="w-full px-4 py-3 rounded-xl" />
            </Labeled>
            <Labeled label="موعد التسليم">
              <input type="date" value={form.deliveryDate} onChange={(e) => field('deliveryDate', e.target.value)} className="w-full px-4 py-3 rounded-xl" />
            </Labeled>
            <div className="grid sm:grid-cols-3 gap-3">
              <Labeled label="المبلغ الإجمالي">
                <input type="number" value={form.totalAmount} onChange={(e) => field('totalAmount', e.target.value)} className="w-full px-4 py-3 rounded-xl" />
              </Labeled>
              <Labeled label="المدفوع الآن">
                <input type="number" value={form.paidNow} onChange={(e) => field('paidNow', e.target.value)} className="w-full px-4 py-3 rounded-xl" />
              </Labeled>
              <Labeled label="المتبقي">
                <input readOnly value={Math.max((parseFloat(form.totalAmount) || 0) - (parseFloat(form.paidNow) || 0), 0)} className="w-full px-4 py-3 rounded-xl bg-gray-50" />
              </Labeled>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <Labeled label="الأولوية">
                <select value={form.priority} onChange={(e) => field('priority', e.target.value)} className="w-full px-4 py-3 rounded-xl">
                  {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                </select>
              </Labeled>
              <Labeled label="حالة الطلب">
                <select value={form.status} onChange={(e) => field('status', e.target.value)} className="w-full px-4 py-3 rounded-xl">
                  {STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </Labeled>
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={saveNewOrder} disabled={saving} style={{ backgroundColor: '#1d4ed8', color: '#ffffff' }} className="flex-1 px-4 py-3 rounded-xl font-medium disabled:opacity-60">{saving ? 'جاري الحفظ...' : 'حفظ الطلب'}</button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-3 rounded-xl border flex-1">إلغاء</button>
          </div>
        </Modal>
      )}

      {editing && (
        <Modal title="تعديل الطلب" onClose={() => setEditing(null)}>
          <div className="space-y-4">
            <ClientFields
              name={editing.clientName}
              phone={editing.phone || ''}
              clients={clients}
              onName={(value) => setEditing({ ...editing, clientName: value })}
              onPhone={(value) => setEditing({ ...editing, phone: value })}
            />
            <Labeled label="تفاصيل الطلب">
              <textarea value={editing.details} onChange={(e) => setEditing({ ...editing, details: e.target.value })} rows={3} className="w-full px-4 py-3 rounded-xl" />
            </Labeled>
            <Labeled label="موعد التسليم">
              <input type="date" value={editing.deliveryDate || ''} onChange={(e) => setEditing({ ...editing, deliveryDate: e.target.value })} className="w-full px-4 py-3 rounded-xl" />
            </Labeled>
            <div className="grid sm:grid-cols-3 gap-3">
              <Labeled label="المبلغ">
                <input type="number" value={editing.totalAmount} onChange={(e) => setEditing({ ...editing, totalAmount: e.target.value })} className="w-full px-4 py-3 rounded-xl" />
              </Labeled>
              <Labeled label="الأولوية">
                <select value={editing.priority} onChange={(e) => setEditing({ ...editing, priority: e.target.value })} className="w-full px-4 py-3 rounded-xl">
                  {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                </select>
              </Labeled>
              <Labeled label="الحالة">
                <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })} className="w-full px-4 py-3 rounded-xl">
                  {STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </Labeled>
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={saveEdit} disabled={saving} style={{ backgroundColor: '#1d4ed8', color: '#ffffff' }} className="flex-1 px-4 py-3 rounded-xl font-medium disabled:opacity-60">{saving ? 'جاري الحفظ...' : 'حفظ التعديل'}</button>
            <button onClick={() => setEditing(null)} className="px-4 py-3 rounded-xl border flex-1">إلغاء</button>
          </div>
        </Modal>
      )}

      {selectedOrder && (
        <Modal title={selectedOrder.clients?.name || 'تفاصيل الطلب'} onClose={() => setSelectedOrder(null)}>
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-primary-50 rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-1">المبلغ الإجمالي</p>
                <p className="text-lg font-semibold">{selectedOrder.total_amount} ر.س</p>
              </div>
              <div className="bg-primary-50 rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-1">المدفوع / المتبقي</p>
                <p className="text-lg font-semibold text-primary-700">{selectedOrder.paid} / {selectedOrder.remaining} ر.س</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">تفاصيل الطلب</p>
              <p className="text-sm">{selectedOrder.details || '-'}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <Info label="الجوال" value={selectedOrder.clients?.phone || '-'} />
              <Info label="الأولوية" value={selectedOrder.priority || 'عادي'} />
              <Info label="الحالة" value={selectedOrder.status} />
              <Info label="موعد التسليم" value={selectedOrder.delivery_date || '-'} />
              <Info label="تاريخ الطلب" value={String(selectedOrder.created_at || selectedOrder.pickup_date || '-').slice(0, 10)} />
            </div>
          </div>
          <div className="flex gap-3 mt-8">
            <button
              type="button"
              onClick={() => { openEdit(selectedOrder); setSelectedOrder(null) }}
              style={{ backgroundColor: '#1d4ed8', color: '#ffffff' }}
              className="flex-1 px-4 py-3 rounded-xl font-medium"
            >
              تعديل الطلب
            </button>
            <button type="button" onClick={() => setSelectedOrder(null)} className="flex-1 px-4 py-3 rounded-xl border">إغلاق</button>
          </div>
        </Modal>
      )}

      {paymentOrder && (
        <Modal title="تسجيل دفعة" onClose={() => setPaymentOrder(null)} narrow>
          <p className="text-sm text-gray-500 mb-4">المتبقي الحالي: {paymentOrder.remaining} ر.س</p>
          <input
            type="number"
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
            placeholder="أدخل المبلغ"
            className="w-full px-4 py-3 rounded-xl mb-4"
          />
          <div className="flex gap-3">
            <button onClick={addPayment} style={{ backgroundColor: '#1d4ed8', color: '#ffffff' }} className="flex-1 px-4 py-3 rounded-xl font-medium">حفظ الدفعة</button>
            <button onClick={() => setPaymentOrder(null)} className="px-4 py-3 rounded-xl border flex-1">إلغاء</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function FilterChip({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={on ? { backgroundColor: '#1d4ed8', color: '#ffffff', borderColor: '#1d4ed8' } : { backgroundColor: '#ffffff', color: '#121d31' }}
      className="w-full sm:w-auto px-4 py-2 rounded-xl border text-sm font-medium text-center"
    >
      {label}
    </button>
  )
}

function Modal({ title, onClose, children, narrow = false }: { title: string; onClose: () => void; children: ReactNode; narrow?: boolean }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className={`bg-white rounded-2xl w-full max-h-[90vh] overflow-y-auto p-6 ${narrow ? 'max-w-md' : 'max-w-3xl'}`} onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-semibold text-primary-900">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5 text-gray-700">{label}</span>
      {children}
    </label>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p>{value}</p>
    </div>
  )
}
