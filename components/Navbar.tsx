'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Menu, X, LayoutDashboard, List, Plus, Download } from 'lucide-react'

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
    }
    checkUser()

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  if (!user || pathname === '/') return null

  const links = [
    { href: '/dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
    { href: '/orders', label: 'الطلبات', icon: List },
    { href: '/orders/new', label: 'إضافة طلب', icon: Plus },
    { href: '/backup', label: 'نسخة احتياطية', icon: Download },
  ]

  return (
    <>
      {/* زر الفتح */}
      <button
        onClick={() => setOpen(true)}
        className="fixed top-4 right-4 z-50 bg-white border border-burgundy-200 p-2 rounded-xl shadow-sm hover:bg-burgundy-50"
      >
        <Menu size={22} className="text-burgundy-900" />
      </button>

      {/* الخلفية المعتمة */}
      {open && (
        <div
          className="fixed inset-0 bg-black/30 z-40"
          onClick={() => setOpen(false)}
        />
      )}

      {/* الشريط الجانبي */}
      <aside
        className={`fixed top-0 right-0 h-full w-64 bg-white border-l border-burgundy-100 shadow-lg z-50 transform transition-transform duration-300 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-5 border-b border-burgundy-100">
          <span className="font-semibold text-burgundy-900 text-lg">نظام العملاء</span>
          <button onClick={() => setOpen(false)} className="text-burgundy-700">
            <X size={22} />
          </button>
        </div>

        <nav className="p-4 space-y-2">
          {links.map((link) => {
            const Icon = link.icon
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-burgundy-700 text-white'
                    : 'text-burgundy-900 hover:bg-burgundy-50'
                }`}
              >
                <Icon size={18} />
                {link.label}
              </Link>
            )
          })}
        </nav>
      </aside>
    </>
  )
}
