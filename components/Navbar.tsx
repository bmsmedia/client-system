'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      setLoading(false)
    }
    checkUser()

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  if (loading || !user || pathname === '/') return null

  const links = [
    { href: '/dashboard', label: 'لوحة التحكم' },
    { href: '/orders', label: 'الطلبات' },
    { href: '/orders/new', label: 'إضافة طلب' },
    { href: '/backup', label: 'نسخة احتياطية' },
  ]

  return (
    <nav className="bg-white border-b border-burgundy-100 px-6 py-4">
      <div className="flex gap-6 items-center justify-between">
        <span className="font-semibold text-burgundy-900 text-lg">نظام العملاء</span>
        <div className="flex gap-4">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm px-3 py-1 rounded-lg ${
                pathname === link.href
                  ? 'bg-burgundy-700 text-white'
                  : 'text-burgundy-900 hover:bg-burgundy-50'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  )
}
