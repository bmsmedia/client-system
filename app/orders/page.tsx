'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function OrdersList() {
  const router = useRouter()
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadOrders()
  }, [])

  const loadOrders = async () => {
    const { data } = await supabase
      .from('orders')
      .select('*, clients(name, phone)')
      .order('created_at', { ascending: false })
    setOrders(data || [])
    setLoading(false)
  }

  const deleteOrder = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الطلب؟')) return
    const { error } = await supabase.from('orders').delete().eq('id', id)
    if (!error) {
      setOrders(orders.filter(o => o.id !== id))
    } else {
      alert('خطأ في الحذف')
    }
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-semibold text-burgundy-900">الطلبات</h1>
        <Link href="/orders/new" className="bg-burgundy-700 text-white px-6 py-3 rounded-xl">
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
                <th className="py-3 px-4 font-medium">اسم العميل</th>
                <th className="py-3 px-4 font-medium">تفاصيل الطلب</th>
                <th className="py-3 px-4 font-medium">تاريخ التسليم</th>
                <th className="py-3 px-4 font-medium">المبلغ</th>
                <th className="py-3 px-4 font-medium">الحالة</th>
                <th className="py-3 px-4 font-medium text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-burgundy-50 hover:bg-burgundy-50/40">
                  <td className="py-4 px-4 font-medium">{order.clients?.name || '-'}</td>
                  <td className="py-4 px-4 max-w-[200px] truncate">{order.details || '-'}</td>
                  <td className="py-4 px-4">{order.delivery_date || '-'}</td>
                  <td className="py-4 px-4">{order.total_amount} ر.س</td>
                  <td className="py-4 px-4">
                    <span className={`px-3 py-1 rounded-full text-xs ${
                      order.status === 'تم التنفيذ' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-center gap-3">
                      <Link href={`/orders/${order.id}`} title="عرض" className="text-gray-500 hover:text-burgundy-700">
                        👁️
                      </Link>
                      <Link href={`/orders/${order.id}/edit`} title="تعديل" className="text-gray-500 hover:text-blue-600">
                        ✏️
                      </Link>
                      <button onClick={() => deleteOrder(order.id)} title="حذف" className="text-gray-500 hover:text-red-600">
                        🗑️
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
