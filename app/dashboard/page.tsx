'use client'

import { useEffect, useState } from 'react'
import { clearRemember } from '@/lib/remember'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, List, BarChart3 } from 'lucide-react'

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
  const [todayStats, setTodayStats] = useState({ dueToday: 0, urgent: 0, remaining: 0 })
  const [recentOrders, setRecentOrders] = useState<any[]>([])

  useEffect(() => {
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        window.location.replace('/')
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

    const list = orders || []
    const totalRevenue = list.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0)
    const inProgress = list.filter(o => o.status === 'جاري التصميم' || o.status === 'قيد التنفيذ').length

    const orderIds = list.map(o => o.id)
    let collected = 0
    if (orderIds.length > 0) {
      const { data: payments } = await supabase
        .from('payments')
        .select('amount')
        .in('order_id', orderIds)
      collected = payments?.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) || 0
    }

    setStats({
      totalOrders: list.length,
      totalRevenue,
      collected,
      remaining: totalRevenue - collected,
      inProgress,
    })

    const { data: recent } = await supabase
      .from('orders')
      .select('*, clients(name)')
      .order('created_at', { ascending: false })
      .limit(10)
    setRecentOrders(recent || [])

    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Riyadh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())
    const { data: allOrders } = await supabase.from('orders').select('id, status, priority, delivery_date, total_amount')
    const { data: allPayments } = await supabase.from('payments').select('order_id, amount')
    const paidByOrder = new Map<string, number>()
    ;(allPayments || []).forEach((payment) => {
      paidByOrder.set(payment.order_id, (paidByOrder.get(payment.order_id) || 0) + (Number(payment.amount) || 0))
    })
    let dueToday = 0
    let urgent = 0
    let remainingNow = 0
    ;(allOrders || []).forEach((order) => {
      const left = Math.max((Number(order.total_amount) || 0) - (paidByOrder.get(order.id) || 0), 0)
      remainingNow += left
      if (order.status === 'تم التسليم') return
      if (order.delivery_date === today) dueToday += 1
      if (order.priority === 'عاجل') urgent += 1
    })
    setTodayStats({ dueToday, urgent, remaining: remainingNow })
  }

  const logout = async () => {
    clearRemember()
    await supabase.auth.signOut({ scope: 'local' })
    window.location.replace('/')
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">جاري التحقق...</div>
  }

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-primary-900">لوحة التحكم</h1>
          <p className="text-sm text-gray-500 mt-1">نظرة عامة على الشهر الحالي</p>
        </div>
        <button onClick={logout} className="text-sm text-primary-700 hover:text-primary-900">
          تسجيل الخروج
        </button>
      </div>

      <div className="mb-10">
        <h2 className="text-lg md:text-xl font-medium text-primary-900 mb-5">ملخص اليوم</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
          <StatCard title="يتسلم اليوم" value={todayStats.dueToday} />
          <StatCard title="طلبات عاجلة" value={todayStats.urgent} />
          <StatCard title="المتبقي الآن" value={`${todayStats.remaining.toLocaleString()} ر.س`} highlight />
        </div>
      </div>

      <div className="mb-10">
        <h2 className="text-lg md:text-xl font-medium text-primary-900 mb-5">تقرير الشهر الحالي</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
          <StatCard title="إجمالي الطلبات" value={stats.totalOrders} />
          <StatCard title="قيمة الشغل" value={`${stats.totalRevenue.toLocaleString()} ر.س`} />
          <StatCard title="المحصّل" value={`${stats.collected.toLocaleString()} ر.س`} />
          <StatCard title="المتبقي" value={`${stats.remaining.toLocaleString()} ر.س`} highlight />
          <StatCard title="قيد العمل" value={stats.inProgress} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
        <Link href="/orders/new" className="rounded-2xl shadow-sm text-center block py-10 bg-primary-700 text-white hover:bg-primary-800 transition">
          <Plus className="mx-auto mb-3" size={28} />
          <p className="font-medium text-base md:text-lg">إضافة طلب جديد</p>
        </Link>
        <Link href="/orders" className="card hover:shadow-md text-center block py-10">
          <List className="mx-auto mb-3 text-primary-700" size={28} />
          <p className="font-medium text-primary-900 text-base md:text-lg">كل الطلبات</p>
        </Link>
        <Link href="/reports" className="card hover:shadow-md text-center block py-10">
          <BarChart3 className="mx-auto mb-3 text-primary-700" size={28} />
          <p className="font-medium text-primary-900 text-base md:text-lg">التقارير</p>
        </Link>
      </div>

      <div className="mt-12">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg md:text-xl font-medium text-primary-900">أحدث الطلبات</h2>
          <Link href="/orders" className="text-primary-700 hover:underline text-sm font-medium">عرض الكل</Link>
        </div>
        <div className="card">
          {recentOrders.length === 0 ? (
            <p className="text-center text-gray-500 py-6">لا توجد طلبات بعد</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentOrders.map((order) => (
                <Link key={order.id} href="/orders" className="flex justify-between items-center py-3 gap-4 hover:bg-gray-50 px-2 rounded-lg">
                  <div className="min-w-0">
                    <p className="font-medium text-primary-900">{order.clients?.name || '-'}</p>
                    <p className="text-xs text-gray-500 truncate">{order.details}</p>
                  </div>
                  <div className="text-left shrink-0">
                    <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800">{order.status}</span>
                    <p className="text-sm mt-1">{order.total_amount} ر.س</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StatCard({ title, value, highlight = false }: { title: string; value: string | number; highlight?: boolean }) {
  return (
    <div className={`card text-center ${highlight ? 'ring-2 ring-primary-500' : ''}`}>
      <p className="text-sm text-gray-500 mb-1">{title}</p>
      <p className="text-xl md:text-2xl font-semibold text-primary-900">{value}</p>
    </div>
  )
}
