'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { Eye, Pencil, Trash2, DollarSign, MessageCircle } from 'lucide-react'

export default function OrdersList() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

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

    const ordersWithRemaining = await Promise.all(
      ordersData.map(async (order) => {
        const { data: payments } = await supabase
          .from('payments')
          .select('amount')
          .eq('order_id', order.id)
        const paid = payments?.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) || 0
        return { ...order, remaining: (order.total_amount || 0) - paid }
      })
    )

    setOrders(ordersWithRemaining)
    setLoading(false)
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

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-semibold text-burgundy-900">الطلبات</h1>
        <Link href="/orders/new" className="bg-burgundy-700 text-white px-6 py-3 rounded-xl font-medium">
          إضافة طلب جديد
        </Link>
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
                <th className="py-3 px-3 font-medium">الحالة</th>
                <th className="py-3 px-3 font-medium text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-burgundy-50 hover:bg-burgundy-50/40">
                  <td className="py-4 px-3 font-medium">{order.clients?.name || '-'}</td>
                  <td className="py-4 px-3 max-w-[180px] truncate">{order.details || '-'}</td>
                  <td className="py-4 px-3">{order.delivery_date || '-'}</td>
                  <td className="py-4 px-3">{order.total_amount} ر.س</td>
                  <td className="py-4 px-3 font-medium text-burgundy-700">{order.remaining} ر.س</td>
                  <td className="py-4 px-3">
                    <span className={`px-3 py-1 rounded-full text-xs ${
                      order.status === 'تم التنفيذ' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="py-4 px-3">
                    <div className="flex items-center justify-center gap-3">
                      {order.clients?.phone && (
                        <a
                          href={getWhatsAppLink(order.clients.phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="واتساب"
                          className="text-green-600 hover:text-green-800"
                        >
                          <MessageCircle size={18} />
                        </a>
                      )}
                      <Link href={`/orders/${order.id}/payment`} title="تسجيل دفعة" className="text-emerald-600 hover:text-emerald-800">
                        <DollarSign size={18} />
                      </Link>
                      <Link href={`/orders/${order.id}`} title="عرض" className="text-gray-500 hover:text-burgundy-700">
                        <Eye size={18} />
                      </Link>
                      <Link href={`/orders/${order.id}/edit`} title="تعديل" className="text-gray-500 hover:text-blue-600">
                        <Pencil size={18} />
                      </Link>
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
    </div>
  )
}
