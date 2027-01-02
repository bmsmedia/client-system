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

  const exportData = async () => {
    setLoading(true)
    setMessage('')
    setError('')

    const { data: clients, error: cErr } = await supabase.from('clients').select('*')
    const { data: orders, error: oErr } = await supabase.from('orders').select('*, clients(name, phone)')
    const { data: payments, error: pErr } = await supabase.from('payments').select('*')

    if (cErr || oErr || pErr) {
      setError('تعذر تجهيز النسخة. حاول مرة أخرى.')
      setLoading(false)
      return
    }

    const paidByOrder = new Map<string, number>()
    ;(payments || []).forEach((payment) => {
      const id = payment.order_id as string
      paidByOrder.set(id, (paidByOrder.get(id) || 0) + (Number(payment.amount) || 0))
    })
    const orderName = new Map((orders || []).map((order) => [order.id, order.clients?.name || '']))

    const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
${sheet('العملاء', ['الاسم', 'الجوال', 'ملاحظات', 'عميل مميز'], (clients || []).map((client) => [
  client.name, client.phone, client.notes, client.is_vip ? 'نعم' : 'لا',
]))}
${sheet('الطلبات', ['العميل', 'الجوال', 'التفاصيل', 'الحالة', 'الأولوية', 'موعد الاستلام', 'موعد التسليم', 'المبلغ', 'المدفوع', 'المتبقي'], (orders || []).map((order) => {
  const total = Number(order.total_amount) || 0
  const paid = paidByOrder.get(order.id) || 0
  return [
    order.clients?.name || '',
    order.clients?.phone || '',
    order.details,
    order.status,
    order.priority,
    order.pickup_date,
    order.delivery_date,
    total,
    paid,
    total - paid,
  ]
}))}
${sheet('الدفعات', ['العميل', 'المبلغ', 'تاريخ الدفع'], (payments || []).map((payment) => [
  orderName.get(payment.order_id) || '',
  Number(payment.amount) || 0,
  payment.payment_date,
]))}
</Workbook>`

    const blob = new Blob([workbook], { type: 'application/vnd.ms-excel;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `backup-${new Date().toISOString().split('T')[0]}.xls`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)

    setMessage('تم تنزيل ملف إكسل')
    setLoading(false)
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <h1 className="text-2xl md:text-3xl font-semibold text-[#121d31] mb-6">نسخة احتياطية</h1>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 md:p-6 max-w-lg">
        <p className="mb-6 text-gray-600">تنزيل العملاء والطلبات والدفعات في ملف إكسل واحد.</p>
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
