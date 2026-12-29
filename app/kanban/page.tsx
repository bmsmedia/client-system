'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const columns = [
  { id: 'جديد', title: 'جديد' },
  { id: 'قيد التنفيذ', title: 'قيد التنفيذ' },
  { id: 'في انتظار العميل', title: 'في انتظار العميل' },
  { id: 'تم التنفيذ', title: 'تم التنفيذ' },
]

export default function KanbanPage() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadOrders()
  }, [])

  const loadOrders = async () => {
    const { data } = await supabase
      .from('orders')
      .select('*, clients(name)')
      .order('created_at', { ascending: false })
    setOrders(data || [])
    setLoading(false)
  }

  const updateStatus = async (orderId: string, newStatus: string) => {
    await supabase.from('orders').update({ status: newStatus }).eq('id', orderId)
    loadOrders()
  }

  if (loading) return <div className="p-8">جاري التحميل...</div>

  return (
    <div className="min-h-screen p-6">
      <h1 className="text-3xl font-semibold text-burgundy-900 mb-8">لوحة الكانبان</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {columns.map((col) => (
          <div key={col.id} className="bg-white/60 rounded-2xl p-4 min-h-[400px]">
            <h2 className="font-medium text-burgundy-900 mb-4 text-center">{col.title}</h2>
            <div className="space-y-3">
              {orders
                .filter((o) => o.status === col.id)
                .map((order) => (
                  <div key={order.id} className="card p-4 shadow-sm">
                    <p className="font-medium text-sm">{order.clients?.name}</p>
                    <p className="text-xs text-gray-600 mt-1 line-clamp-2">{order.details}</p>
                    <p className="text-xs mt-2 text-burgundy-700">{order.total_amount} ر.س</p>
                    <select
                      value={order.status}
                      onChange={(e) => updateStatus(order.id, e.target.value)}
                      className="mt-3 w-full text-xs border rounded-lg p-1"
                    >
                      {columns.map((c) => (
                        <option key={c.id} value={c.id}>{c.title}</option>
                      ))}
                    </select>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
