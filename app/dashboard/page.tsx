'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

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

  useEffect(() => {
    checkUser()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/')
      return
    }
    await loadMonthlyStats()
    setLoading(false)
  }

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
      const inProgress = orders.filter(o => o.status !== 'تم التنفيذ').length

      // حساب المحصل من الدفعات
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
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>
  }

  return (
    <div className="p-6 md:p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-semibold text-burgundy-900">لوحة التحكم</h1>
        <button
          onClick={() => supabase.auth.signOut().then(() => router.push('/'))}
          className="text-sm text-burgundy-700 hover:underline"
        >
          تسجيل الخروج
        </button>
      </div>

      <div className="mb-10">
        <h2 className="text-xl font-medium text-burgundy-900 mb-4">تقرير الشهر الحالي</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <StatCard title="إجمالي الطلبات" value={stats.totalOrders} />
          <StatCard title="قيمة الشغل" value={`${stats.totalRevenue.toLocaleString()} ر.س`} />
          <StatCard title="المحصّل" value={`${stats.collected.toLocaleString()} ر.س`} />
          <StatCard title="المتبقي" value={`${stats.remaining.toLocaleString()} ر.س`} highlight />
          <StatCard title="قيد التنفيذ" value={stats.inProgress} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <a href="/clients/new" className="card hover:shadow-md text-center block py-8">
          <p className="font-medium text-burgundy-900 text-lg">إضافة عميل جديد</p>
        </a>
        <a href="/clients" className="card hover:shadow-md text-center block py-8">
          <p className="font-medium text-burgundy-900 text-lg">كل العملاء</p>
        </a>
        <a href="/kanban" className="card hover:shadow-md text-center block py-8">
          <p className="font-medium text-burgundy-900 text-lg">لوحة الكانبان</p>
        </a>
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
