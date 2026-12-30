'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { LayoutDashboard, List, Plus, Download, LogOut } from 'lucide-react'

export default function Navbar() {
  const pathname = usePathname()
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
    }
    check()
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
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
      <aside className="fixed top-0 right-0 h-full w-64 bg-primary-900 text-white z-40 flex flex-col">
        <div className="p-6 border-b border-primary-800">
          <h1 className="text-lg font-semibold">نظام العملاء</h1>
          <p className="text-xs text-primary-200 mt-1">إدارة الطلبات</p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {links.map((link) => {
            const Icon = link.icon
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-primary-700 text-white'
                    : 'text-primary-100 hover:bg-primary-800'
                }`}
              >
                <Icon size={18} />
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-primary-800">
          <button
            onClick={() => supabase.auth.signOut()}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-primary-100 hover:bg-primary-800 w-full"
          >
            <LogOut size={18} />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      <div className="hidden md:block w-64 shrink-0" />
    </>
  )
}
