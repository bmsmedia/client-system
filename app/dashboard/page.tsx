'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, List, Download } from 'lucide-react'

export default function Dashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    collected: 0,
    remaining: 0,
    inProgress: 0,
  })
  const [recentOrders, setRecentOrders] = useState<any[]>([])

  useEffect(() => {
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.replace('/')
        return
      }
      await loadMonthlyStats()
      setLoading(false)
    }
    check()
  }, [router])

  const loadMonthlyStats = async () => {
    const now = new Date()
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]

    const { data: orders } = await supabase
      .from('orders')
      .select('total_amount, status, id')
      .gte('created_at', firstDay)
      .lte('created_at', lastDay + 'T23:59:59')

    if (orders) {
      const totalRevenue = orders.reduce((sum, o) => sum + (o.total_amount || 0), 0)
      const inProgress = orders.filter(o => o.status !== 'تم التسليم').length

      const orderIds = orders.map(o => o.id)
      let collected = 0
      if (orderIds.length > 0) {
        const { data: payments } = await supabase
          .from('payments')
          .select('amount')
          .in('order_id', orderIds)
        collected = payments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0
      }

      setStats({
        totalOrders: orders.length,
        totalRevenue,
        collected,
        remaining: totalRevenue - collected,
        inProgress,
      })

      // أحدث 5 طلبات
      const { data: recent } = await supabase
        .from('orders')
        .select('*, clients(name)')
        .order('created_at', { ascending: false })
        .limit(10)
      setRecentOrders(recent || [])
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">جاري التحقق...</div>
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-burgundy-900">لوحة التحكم</h1>
          <p className="text-sm text-gray-500 mt-1">نظرة عامة على الشهر الحالي</p>
        </div>
        <button
          onClick={() => supabase.auth.signOut().then(() => router.replace('/'))}
          className="text-sm text-burgundy-700 hover:text-burgundy-900 transition"
        >
          تسجيل الخروج
        </button>
      </div>

      <div className="mb-10">
        <h2 className="text-lg md:text-xl font-medium text-burgundy-900 mb-5">تقرير الشهر الحالي</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
          <StatCard title="إجمالي الطلبات" value={stats.totalOrders} />
          <StatCard title="قيمة الشغل" value={`${stats.totalRevenue.toLocaleString()} ر.س`} />
          <StatCard title="المحصّل" value={`${stats.collected.toLocaleString()} ر.س`} />
          <StatCard title="المتبقي" value={`${stats.remaining.toLocaleString()} ر.س`} highlight />
          <StatCard title="قيد التنفيذ" value={stats.inProgress} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
        <Link href="/orders/new" className="card hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center block py-10 bg-primary-700 text-white group">
          <Plus className="mx-auto mb-3 group-hover:scale-110 transition" size={28} />
          <p className="font-medium text-base md:text-lg">إضافة طلب جديد</p>
        </Link>
        <Link href="/orders" className="card hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center block py-10 group">
          <List className="mx-auto mb-3 text-burgundy-700 group-hover:scale-110 transition" size={28} />
          <p className="font-medium text-burgundy-900 text-base md:text-lg">كل الطلبات</p>
        </Link>
        <Link href="/backup" className="card hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center block py-10 group">
          <Download className="mx-auto mb-3 text-burgundy-700 group-hover:scale-110 transition" size={28} />
          <p className="font-medium text-burgundy-900 text-base md:text-lg">نسخة احتياطية</p>
        </Link>
      </div>

      {/* أحدث الطلبات */}
      <div className="mt-12">
        <h2 className="text-lg md:text-xl font-medium text-burgundy-900 mb-4">أحدث الطلبات</h2>
        <div className="card">
          {recentOrders.length === 0 ? (
            <p className="text-center text-gray-500 py-6">لا توجد طلبات بعد</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <div key={order.id} className="flex justify-between items-center py-3 border-b border-burgundy-50 last:border-0 hover:bg-burgundy-50/40 px-2 rounded-lg transition">
                  <div>
                    <p className="font-medium">{order.clients?.name || '-'}</p>
                    <p className="text-xs text-gray-500">{order.details}</p>
                  </div>
                  <div className="text-left">
                    <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800">{order.status}</span>
                    <p className="text-sm mt-1">{order.total_amount} ر.س</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          {recentOrders.length >= 5 && (
            <div className="text-center mt-4">
              <Link href="/orders" className="text-primary-700 hover:underline text-sm font-medium">عرض الكل</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StatCard({ title, value, highlight = false }: { title: string; value: string | number; highlight?: boolean }) {
  return (
    <div className={`card text-center ${highlight ? 'ring-2 ring-burgundy-500' : ''}`}>
      <p className="text-sm text-gray-500 mb-1">{title}</p>
      <p className="text-2xl font-semibold text-burgundy-900">{value}</p>
    </div>
  )
}
