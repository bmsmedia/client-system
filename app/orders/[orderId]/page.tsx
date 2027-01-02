'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useParams } from 'next/navigation'
import Link from 'next/link'

export default function OrderDetail() {
  const params = useParams()
  const [order, setOrder] = useState<any>(null)
  const [payments, setPayments] = useState<any[]>([])
  const [images, setImages] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadOrder()
  }, [])

  const loadOrder = async () => {
    const { data: orderData } = await supabase
      .from('orders')
      .select('*, clients(name, phone)')
      .eq('id', params.orderId)
      .single()

    const { data: paymentsData } = await supabase
      .from('payments')
      .select('*')
      .eq('order_id', params.orderId)
      .order('payment_date', { ascending: false })

    setOrder(orderData)
    setPayments(paymentsData || [])

    // Load images from storage
    const { data: files } = await supabase.storage
      .from('references')
      .list(params.orderId as string)

    if (files) {
      const urls = files.map(f => 
        supabase.storage.from('references').getPublicUrl(`${params.orderId}/${f.name}`).data.publicUrl
      )
      setImages(urls)
    }
    setLoading(false)
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)

    const fileName = `${Date.now()}-${file.name}`
    const { error } = await supabase.storage
      .from('references')
      .upload(`${params.orderId}/${fileName}`, file)

    if (!error) {
      loadOrder()
    } else {
      alert('خطأ في رفع الصورة: ' + error.message)
    }
    setUploading(false)
  }

  const totalPaid = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
  const remaining = (order?.total_amount || 0) - totalPaid

  if (loading || !order) return <div className="p-8">جاري التحميل...</div>

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">تفاصيل الطلب</h1>
        <div className="flex gap-3">
          <Link href={`/orders/${params.orderId}/edit`} className="px-4 py-2 rounded-xl border text-sm">تعديل</Link>
          <Link href={`/clients/${order.client_id}`} className="text-sm text-burgundy-700">رجوع</Link>
        </div>
      </div>

      <div className="card mb-6">
        <p className="text-lg font-medium mb-4">{order.details}</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <div>الحالة: <span className="font-medium">{order.status}</span></div>
          <div>الأولوية: {order.priority}</div>
          <div>نسبة الإنجاز: {order.progress || 0}%</div>
          <div>تاريخ الطلب: {String(order.created_at || order.pickup_date || '-').slice(0, 10)}</div>
          <div>موعد التسليم: {order.delivery_date || '-'}</div>
          <div>نوع الشغل: {order.job_type || '-'}</div>
          <div>المبلغ الإجمالي: {order.total_amount} ر.س</div>
          <div>المدفوع: {totalPaid} ر.س</div>
          <div className="font-semibold text-burgundy-700">المتبقي: {remaining} ر.س</div>
        </div>
      </div>

      {/* Images */}
      <div className="card mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-medium">صور المراجع</h2>
          <label className="bg-burgundy-700 text-white px-4 py-2 rounded-xl text-sm cursor-pointer">
            {uploading ? 'جاري الرفع...' : 'رفع صورة'}
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" disabled={uploading} />
          </label>
        </div>
        {images.length === 0 ? (
          <p className="text-gray-500 text-sm">لا توجد صور</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {images.map((url, i) => (
              <a key={i} href={url} target="_blank" rel="noreferrer">
                <img src={url} alt="مرجع" className="w-full h-32 object-cover rounded-xl" />
              </a>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-medium">سجل الدفعات</h2>
        <Link href={`/orders/${params.orderId}/payment`} className="bg-burgundy-700 text-white px-4 py-2 rounded-xl text-sm">
          إضافة دفعة
        </Link>
      </div>

      {payments.length === 0 ? (
        <div className="card text-center py-6 text-gray-500">لا توجد دفعات</div>
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <div key={p.id} className="card flex justify-between items-center">
              <span>{p.payment_date}</span>
              <span className="font-medium">{p.amount} ر.س</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
