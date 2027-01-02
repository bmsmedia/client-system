'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

function xml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '\u0026amp;')
    .replace(/</g, '\u0026lt;')
    .replace(/>/g, '\u0026gt;')
    .replace(/"/g, '\u0026quot;')
}

function sheet(name: string, headers: string[], rows: unknown[][]) {
  const head = `<Row>${headers.map((h) => `<Cell><Data ss:Type="String">${xml(h)}</Data></Cell>`).join('')}</Row>`
  const body = rows.map((row) => {
    const cells = row.map((cell) => {
      const numeric = typeof cell === 'number' && Number.isFinite(cell)
      return `<Cell><Data ss:Type="${numeric ? 'Number' : 'String'}">${xml(cell)}</Data></Cell>`
    }).join('')
    return `<Row>${cells}</Row>`
  }).join('')
  return `<Worksheet ss:Name="${xml(name)}"><Table>${head}${body}</Table></Worksheet>`
}

export default function BackupPage() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const inRange = (value?: string | null) => {
    if (!fromDate && !toDate) return true
    if (!value) return false
    const day = String(value).slice(0, 10)
    if (fromDate && day < fromDate) return false
    if (toDate && day > toDate) return false
    return true
  }

  const exportData = async () => {
    if (fromDate && toDate && fromDate > toDate) {
      setError('تاريخ البداية لازم يكون قبل تاريخ النهاية')
      return
    }
    setLoading(true)
    setMessage('')
    setError('')

    const { data: clients, error: cErr } = await supabase.from('clients').select('*')
    const { data: orders, error: oErr } = await supabase.from('orders').select('*, clients(name, phone, notes, is_vip)')
    const { data: payments, error: pErr } = await supabase.from('payments').select('*')

    if (cErr || oErr || pErr) {
      setError('تعذر تجهيز النسخة. حاول مرة أخرى.')
      setLoading(false)
      return
    }

    const rangedOrders = (orders || []).filter((order) =>
      inRange(order.created_at || order.delivery_date || order.pickup_date)
    )
    const orderIds = new Set(rangedOrders.map((order) => order.id))
    const rangedPayments = (payments || []).filter((payment) => orderIds.has(payment.order_id))
    const clientIds = new Set(rangedOrders.map((order) => order.client_id).filter(Boolean))
    const rangedClients = (fromDate || toDate)
      ? (clients || []).filter((client) => clientIds.has(client.id))
      : (clients || [])

    const paidByOrder = new Map<string, number>()
    ;(payments || []).forEach((payment) => {
      if (!orderIds.has(payment.order_id)) return
      paidByOrder.set(payment.order_id, (paidByOrder.get(payment.order_id) || 0) + (Number(payment.amount) || 0))
    })
    const orderById = new Map(rangedOrders.map((order) => [order.id, order]))

    const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
${sheet('العملاء', ['الاسم', 'الجوال', 'ملاحظات', 'عميل مميز', 'تاريخ الإضافة'], rangedClients.map((client) => [
  client.name,
  client.phone,
  client.notes,
  client.is_vip ? 'نعم' : 'لا',
  client.created_at ? String(client.created_at).slice(0, 10) : '',
]))}
${sheet('الطلبات', ['اسم العميل', 'الجوال', 'ملاحظات العميل', 'الحالة', 'الأولوية', 'موعد الاستلام', 'موعد التسليم', 'المبلغ', 'المدفوع', 'المتبقي', 'تاريخ الطلب'], rangedOrders.map((order) => {
  const total = Number(order.total_amount) || 0
  const paid = paidByOrder.get(order.id) || 0
  return [
    order.clients?.name || '',
    order.clients?.phone || '',
    order.clients?.notes || '',
    order.status,
    order.priority,
    order.pickup_date,
    order.delivery_date,
    total,
    paid,
    total - paid,
    order.created_at ? String(order.created_at).slice(0, 10) : '',
  ]
}))}
${sheet('الدفعات', ['اسم العميل', 'الجوال', 'موعد التسليم', 'الحالة', 'مبلغ الدفعة', 'تاريخ الدفع'], rangedPayments.map((payment) => {
  const order = orderById.get(payment.order_id)
  return [
    order?.clients?.name || '',
    order?.clients?.phone || '',
    order?.delivery_date || '',
    order?.status || '',
    Number(payment.amount) || 0,
    payment.payment_date || (payment.created_at ? String(payment.created_at).slice(0, 10) : ''),
  ]
}))}
</Workbook>`

    const blob = new Blob([workbook], { type: 'application/vnd.ms-excel;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const stamp = fromDate || toDate ? `${fromDate || 'البداية'}_${toDate || 'النهاية'}` : new Date().toISOString().split('T')[0]
    a.download = `backup-${stamp}.xls`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)

    setMessage(`تم تنزيل ملف إكسل (${rangedOrders.length} طلب)`)
    setLoading(false)
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <h1 className="text-2xl md:text-3xl font-semibold text-[#121d31] mb-6">نسخة احتياطية</h1>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 md:p-6 max-w-xl">
        <p className="mb-5 text-gray-600">تنزيل العملاء والطلبات والدفعات في ملف إكسل. تفاصيل الطلب لا تُدرج في الملف.</p>
        <div className="grid sm:grid-cols-2 gap-3 mb-5">
          <label className="block text-sm">
            <span className="block mb-1.5 text-gray-700">من تاريخ</span>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full px-4 py-3 rounded-xl" />
          </label>
          <label className="block text-sm">
            <span className="block mb-1.5 text-gray-700">إلى تاريخ</span>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full px-4 py-3 rounded-xl" />
          </label>
        </div>
        <p className="mb-5 text-xs text-gray-400">اترك التاريخين فاضيين لتنزيل كل البيانات الموجودة.</p>
        <button
          type="button"
          onClick={exportData}
          disabled={loading}
          style={{ backgroundColor: '#1d4ed8', color: '#ffffff' }}
          className="w-full px-5 py-3 rounded-xl font-semibold disabled:opacity-60"
        >
          {loading ? 'جاري التجهيز...' : 'تنزيل ملف إكسل'}
        </button>
        {message && <p className="mt-4 text-sm text-green-700">{message}</p>}
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  )
}
