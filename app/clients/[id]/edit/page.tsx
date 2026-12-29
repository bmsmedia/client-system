'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'

export default function EditClient() {
  const params = useParams()
  const router = useRouter()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [isVip, setIsVip] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadClient()
  }, [])

  const loadClient = async () => {
    const { data } = await supabase.from('clients').select('*').eq('id', params.id).single()
    if (data) {
      setName(data.name)
      setPhone(data.phone || '')
      setNotes(data.notes || '')
      setIsVip(data.is_vip)
    }
    setLoading(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('clients').update({
      name, phone, notes, is_vip: isVip
    }).eq('id', params.id)

    if (!error) router.push(`/clients/${params.id}`)
    else alert('خطأ في التحديث')
  }

  if (loading) return <div className="p-8">جاري التحميل...</div>

  return (
    <div className="min-h-screen p-6 md:p-8">
      <h1 className="text-3xl font-semibold text-burgundy-900 mb-8">تعديل العميل</h1>
      <form onSubmit={handleSubmit} className="card max-w-2xl space-y-6">
        <div>
          <label className="block text-sm font-medium mb-2">الاسم</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-burgundy-100" required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">الجوال</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-burgundy-100" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">ملاحظات</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} className="w-full px-4 py-3 rounded-xl border border-burgundy-100" />
        </div>
        <div className="flex items-center gap-3">
          <input type="checkbox" checked={isVip} onChange={(e) => setIsVip(e.target.checked)} className="w-5 h-5" />
          <label>عميل VIP</label>
        </div>
        <div className="flex gap-4">
          <button type="submit" className="bg-burgundy-700 text-white px-8 py-3 rounded-xl">حفظ التعديلات</button>
          <button type="button" onClick={() => router.back()} className="px-8 py-3 rounded-xl border">إلغاء</button>
        </div>
      </form>
    </div>
  )
}
