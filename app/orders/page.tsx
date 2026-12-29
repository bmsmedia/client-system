'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

export default function OrdersList() {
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

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="flex justify-between items-center mb-8">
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
        <div className="space-y-4">
          {orders.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`} className="card block hover:shadow-md transition">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-medium text-lg text-burgundy-900">{order.clients?.name || 'بدون اسم'}</h3>
                  <p className="text-sm text-gray-600 mt-1">{order.details}</p>
                  <p className="text-xs text-gray-400 mt-1">{order.clients?.phone}</p>
                </div>
                <div className="text-left">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs ${
                    order.status === 'تم التنفيذ' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {order.status}
                  </span>
                  <p className="mt-2 font-semibold">{order.total_amount} ر.س</p>
                  <p className="text-xs text-gray-500">{order.delivery_date || ''}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
