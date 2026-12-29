'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

export default function ClientDetail() {
  const params = useParams()
  const router = useRouter()
  const [client, setClient] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (params.id) {
      loadData()
    }
  }, [params.id])

  const loadData = async () => {
    const { data: clientData } = await supabase.from('clients').select('*').eq('id', params.id).single()
    const { data: ordersData } = await supabase.from('orders').select('*').eq('client_id', params.id).order('created_at', { ascending: false })
    setClient(clientData)
    setOrders(ordersData || [])
    setLoading(false)
  }

  const getWhatsAppLink = (phone: string) => {
    if (!phone) return '#'
    const clean = phone.replace(/\D/g, '')
    const num = clean.startsWith('0') ? clean.slice(1) : clean
    return `https://wa.me/966${num}`
  }

  if (loading || !client) return <div className="p-8 text-center">جاري التحميل...</div>

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold text-burgundy-900">
            {client.name}
            {client.is_vip && <span className="mr-3 text-xs bg-gold text-white px-3 py-1 rounded-full">VIP</span>}
          </h1>
          <p className="text-gray-600 mt-1">{client.phone || 'لا يوجد رقم'}</p>
        </div>
        <div className="flex gap-3">
          {client.phone && (
            <a href={getWhatsAppLink(client.phone)} target="_blank" className="bg-green-600 text-white px-5 py-2 rounded-xl text-sm">
              واتساب
            </a>
          )}
          <Link href={`/clients/${params.id}/edit`} className="px-5 py-2 rounded-xl border text-sm">تعديل</Link>
          <Link href="/clients" className="px-5 py-2 rounded-xl border text-sm">رجوع</Link>
        </div>
      </div>

      {client.notes && (
        <div className="card mb-8">
          <h3 className="font-medium mb-2">ملاحظات</h3>
          <p className="text-gray-700 whitespace-pre-wrap">{client.notes}</p>
        </div>
      )}

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-medium">الطلبات ({orders.length})</h2>
        <Link href={`/clients/${params.id}/orders/new`} className="bg-burgundy-700 text-white px-6 py-3 rounded-xl">
          إضافة طلب
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="card text-center py-10 text-gray-500">لا توجد طلبات</div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`} className="card block hover:shadow-md transition">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium">{order.details || 'بدون تفاصيل'}</p>
                  <p className="text-sm text-gray-500 mt-1">التسليم: {order.delivery_date || 'غير محدد'}</p>
                  <p className="text-xs text-gray-400 mt-1">{order.job_type} • {order.priority}</p>
                </div>
                <div className="text-left">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs ${
                    order.status === 'تم التنفيذ' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {order.status}
                  </span>
                  <p className="mt-2 font-semibold">{order.total_amount} ر.س</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
