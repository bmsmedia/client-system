'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

export default function ClientsPage() {
  const [clients, setClients] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadClients()
  }, [])

  const loadClients = async () => {
    let query = supabase.from('clients').select('*').order('created_at', { ascending: false })
    if (search) {
      query = query.ilike('name', `%${search}%`)
    }
    const { data } = await query
    setClients(data || [])
    setLoading(false)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    loadClients()
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <h1 className="text-3xl font-semibold text-burgundy-900">العملاء</h1>
        <Link href="/clients/new" className="bg-burgundy-700 text-white px-6 py-3 rounded-xl">
          إضافة عميل
        </Link>
      </div>

      <form onSubmit={handleSearch} className="mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم العميل..."
          className="w-full md:w-96 px-4 py-3 rounded-xl border border-burgundy-100"
        />
      </form>

      {loading ? (
        <p>جاري التحميل...</p>
      ) : clients.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">لا يوجد عملاء</div>
      ) : (
        <div className="grid gap-4">
          {clients.map((client) => (
            <div key={client.id} className="card flex justify-between items-center">
              <div>
                <h3 className="font-medium text-lg">
                  {client.name}
                  {client.is_vip && <span className="mr-2 text-xs bg-gold text-white px-2 py-1 rounded-full">VIP</span>}
                </h3>
                <p className="text-sm text-gray-500">{client.phone}</p>
              </div>
              <div className="flex gap-3">
                <Link href={`/clients/${client.id}`} className="text-burgundy-700 text-sm">عرض</Link>
                <Link href={`/clients/${client.id}/edit`} className="text-sm text-gray-500">تعديل</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
