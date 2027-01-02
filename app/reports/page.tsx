'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'

const FIELDS = [
  { key: 'client', label: 'اسم العميل' },
  { key: 'phone', label: 'الجوال' },
  { key: 'details', label: 'تفاصيل الطلب' },
  { key: 'status', label: 'الحالة' },
  { key: 'priority', label: 'الأولوية' },
  { key: 'created', label: 'تاريخ الطلب' },
  { key: 'delivery', label: 'موعد التسليم' },
  { key: 'total', label: 'المبلغ' },
  { key: 'paid', label: 'المدفوع' },
  { key: 'remaining', label: 'المتبقي' },
  { key: 'notes', label: 'ملاحظات العميل' },
] as const

type FieldKey = (typeof FIELDS)[number]['key']

function reportRowStyle(order: { status?: string; priority?: string }) {
  const delivered = order.status === 'تم التسليم'
  const urgent = order.priority === 'عاجل'
  if (delivered && urgent) return { backgroundColor: '#dcfce7', boxShadow: 'inset -5px 0 0 #dc2626' }
  if (delivered) return { backgroundColor: '#dcfce7' }
  if (urgent) return { backgroundColor: '#fee2e2' }
  return { backgroundColor: '#ffffff' }
}

function localDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function monthRange(offset = 0) {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0)
  return { from: localDate(start), to: localDate(end) }
}

function dayOf(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10)
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export default function ReportsPage() {
  const initial = monthRange(0)
  const [fromDate, setFromDate] = useState(initial.from)
  const [toDate, setToDate] = useState(initial.to)
  const [fields, setFields] = useState<FieldKey[]>(FIELDS.map((field) => field.key))
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async (from = fromDate, to = toDate) => {
    if (from && to && from > to) {
      setError('تاريخ البداية لازم يكون قبل تاريخ النهاية')
      return
    }
    setLoading(true)
    setError('')
    const { data, error: ordersError } = await supabase
      .from('orders')
      .select('*, clients(name, phone, notes)')
      .order('created_at', { ascending: false })

    if (ordersError || !data) {
      setError('تعذر تحميل التقرير')
      setLoading(false)
      return
    }

    const ids = data.map((order) => order.id)
    const paidByOrder = new Map<string, number>()
    if (ids.length) {
      const { data: payments } = await supabase.from('payments').select('order_id, amount').in('order_id', ids)
      ;(payments || []).forEach((payment) => {
        paidByOrder.set(payment.order_id, (paidByOrder.get(payment.order_id) || 0) + (Number(payment.amount) || 0))
      })
    }

    const ranged = data.filter((order) => {
      const day = dayOf(order.created_at)
      if (!day) return false
      return (!from || day >= from) && (!to || day <= to)
    }).map((order) => {
      const total = Number(order.total_amount) || 0
      const paid = paidByOrder.get(order.id) || 0
      return { ...order, paid, remaining: total - paid }
    })

    setOrders(ranged)
    setLoading(false)
  }

  useEffect(() => {
    const start = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        window.location.replace('/')
        return
      }
      load(initial.from, initial.to)
    }
    start()
  }, [])

  const totals = useMemo(() => {
    const total = orders.reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0)
    const paid = orders.reduce((sum, order) => sum + (Number(order.paid) || 0), 0)
    return {
      count: orders.length,
      total,
      paid,
      remaining: total - paid,
    }
  }, [orders])

  const toggle = (key: FieldKey) => {
    setFields((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key])
  }

  const visible = FIELDS.filter((field) => fields.includes(field.key))

  const cell = (order: any, key: FieldKey) => {
    if (key === 'client') return order.clients?.name || '-'
    if (key === 'phone') return order.clients?.phone || '-'
    if (key === 'details') return order.details || '-'
    if (key === 'status') return order.status || '-'
    if (key === 'priority') return order.priority || '-'
    if (key === 'created') return dayOf(order.created_at) || '-'
    if (key === 'delivery') return order.delivery_date || '-'
    if (key === 'total') return `${Number(order.total_amount) || 0} ر.س`
    if (key === 'paid') return `${order.paid} ر.س`
    if (key === 'remaining') return `${order.remaining} ر.س`
    return order.clients?.notes || '-'
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <h1 className="text-2xl md:text-3xl font-semibold text-[#121d31] mb-2">التقارير</h1>
      <p className="text-sm text-gray-500 mb-6">حدد المدة حسب تاريخ إنشاء الطلب، وبعدين اختر التفاصيل اللي تبيها تظهر في التقرير.</p>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 md:p-6 mb-5">
        <div className="flex flex-wrap gap-2 mb-4">
          <button type="button" onClick={() => { const range = monthRange(0); setFromDate(range.from); setToDate(range.to); load(range.from, range.to) }} className="px-4 py-2 rounded-xl border text-sm">هذا الشهر</button>
          <button type="button" onClick={() => { const range = monthRange(-1); setFromDate(range.from); setToDate(range.to); load(range.from, range.to) }} className="px-4 py-2 rounded-xl border text-sm">الشهر الماضي</button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <label className="block text-sm">
            <span className="block mb-1.5 text-gray-700">من تاريخ</span>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full px-4 py-3 rounded-xl" />
          </label>
          <label className="block text-sm">
            <span className="block mb-1.5 text-gray-700">إلى تاريخ</span>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full px-4 py-3 rounded-xl" />
          </label>
          <button type="button" onClick={() => load()} style={{ backgroundColor: '#1d4ed8', color: '#ffffff' }} className="px-5 py-3 rounded-xl font-semibold lg:col-span-2">
            عرض التقرير
          </button>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 md:p-6 mb-5">
        <p className="text-sm font-medium text-[#121d31] mb-3">التفاصيل المطلوبة</p>
        <div className="flex flex-wrap gap-2">
          {FIELDS.map((field) => {
            const on = fields.includes(field.key)
            return (
              <button
                key={field.key}
                type="button"
                onClick={() => toggle(field.key)}
                style={on ? { backgroundColor: '#1d4ed8', color: '#ffffff' } : { backgroundColor: '#f8fafc', color: '#334155' }}
                className="px-3 py-2 rounded-xl text-sm border border-transparent"
              >
                {field.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <Summary title="عدد الطلبات" value={String(totals.count)} />
        <Summary title="إجمالي المبالغ" value={`${totals.total.toLocaleString()} ر.س`} />
        <Summary title="المحصّل" value={`${totals.paid.toLocaleString()} ر.س`} />
        <Summary title="المتبقي" value={`${totals.remaining.toLocaleString()} ر.س`} />
      </div>

      {loading ? (
        <p>جاري تحميل التقرير...</p>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500">لا توجد طلبات في هذه المدة</div>
      ) : visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500">اختر تفصيلة واحدة على الأقل</div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">
          <table className="w-full text-sm text-right min-w-[720px]">
            <thead>
              <tr className="border-b border-gray-100 text-gray-500">
                {visible.map((field) => <th key={field.key} className="py-3 px-3 font-medium">{field.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} style={reportRowStyle(order)}>
                  {visible.map((field) => (
                    <td key={field.key} className="py-3 px-3 align-top">{cell(order, field.key)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Summary({ title, value }: { title: string; value: string }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4">
      <p className="text-xs text-gray-500 mb-1">{title}</p>
      <p className="text-lg font-semibold text-[#121d31]">{value}</p>
    </div>
  )
}
