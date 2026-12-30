'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { ClientRow, isSaudiMobile, onlySaudiDigits, phoneOwner } from '@/lib/phone'

export default function NewClient() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [isVip, setIsVip] = useState(false)
  const [loading, setLoading] = useState(false)
  const [clients, setClients] = useState<ClientRow[]>([])

  useEffect(() => {
    supabase.from('clients').select('id, name, phone').then(({ data }) => setClients(data || []))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      alert('يجب تسجيل الدخول أولاً')
      setLoading(false)
      return
    }

    if (phone && !isSaudiMobile(phone)) {
      alert('رقم الجوال السعودي 10 أرقام ويبدأ بـ 05')
      setLoading(false)
      return
    }
    const owner = phone ? phoneOwner(clients, phone, name) : null
    if (owner) {
      alert(`هذا الرقم مسجل باسم ${owner.name}`)
      setLoading(false)
      return
    }

    const { error } = await supabase.from('clients').insert({
      name,
      phone,
      notes,
      is_vip: isVip,
      user_id: user.id,
    })

    if (!error) {
      router.push('/clients')
    } else {
      alert('حدث خطأ: ' + error.message)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <h1 className="text-3xl font-semibold text-burgundy-900 mb-8">إضافة عميل جديد</h1>
      
      <form onSubmit={handleSubmit} className="card max-w-2xl space-y-6">
        <div>
          <label className="block text-sm font-medium mb-2">اسم العميل *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-burgundy-100 focus:outline-none focus:ring-2 focus:ring-burgundy-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">رقم الجوال</label>
          <input
            type="tel"
            value={phone}
            inputMode="numeric"
            maxLength={10}
            onChange={(e) => setPhone(onlySaudiDigits(e.target.value))}
            className="w-full px-4 py-3 rounded-xl border border-burgundy-100 focus:outline-none focus:ring-2 focus:ring-burgundy-500"
            placeholder="05xxxxxxxx"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">ملاحظات عن العميل</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            className="w-full px-4 py-3 rounded-xl border border-burgundy-100 focus:outline-none focus:ring-2 focus:ring-burgundy-500"
            placeholder="ملاحظات خاصة، تفضيلات، إلخ..."
          />
        </div>

        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="vip"
            checked={isVip}
            onChange={(e) => setIsVip(e.target.checked)}
            className="w-5 h-5 rounded"
          />
          <label htmlFor="vip" className="font-medium">عميل VIP (مميز)</label>
        </div>

        <div className="flex gap-4 pt-4">
          <button
            type="submit"
            disabled={loading}
            className="bg-burgundy-700 hover:bg-burgundy-900 text-white px-8 py-3 rounded-xl font-medium disabled:opacity-50"
          >
            {loading ? 'جاري الحفظ...' : 'حفظ العميل'}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="px-8 py-3 rounded-xl border border-burgundy-200"
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>
  )
}
