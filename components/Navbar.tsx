'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { clearRemember, syncSecureSession } from '@/lib/remember'
import { LayoutDashboard, List, Plus, BarChart3, LogOut, Menu, X } from 'lucide-react'

export default function Navbar() {
  const pathname = usePathname()
  const [user, setUser] = useState<any>(null)
  const [open, setOpen] = useState(true)

  useEffect(() => {
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
    }
    check()
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null)
      if (session) syncSecureSession()
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const apply = () => setOpen(mq.matches)
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])

  if (!user || pathname === '/') return null

  const links = [
    { href: '/dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
    { href: '/orders', label: 'الطلبات', icon: List },
    { href: '/orders/new', label: 'إضافة طلب', icon: Plus },
    { href: '/reports', label: 'التقارير', icon: BarChart3 },
  ]

  const logout = async () => {
    clearRemember()
    await supabase.auth.signOut({ scope: 'local' })
    window.location.replace('/')
  }

  return (
    <>
      {!open && (
        <div className="shrink-0 sticky top-0 z-30 flex h-14 w-full items-center bg-gray-50 px-4 md:block md:h-screen md:w-14 md:bg-transparent md:px-0">
          <button
            onClick={() => setOpen(true)}
            className="text-white p-2.5 rounded-xl shadow-sm md:mt-4 md:mr-3"
            style={{ backgroundColor: '#1d4ed8' }}
            aria-label="فتح القائمة"
          >
            <Menu size={20} />
          </button>
        </div>
      )}

      {open && (
        <button
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setOpen(false)}
          aria-label="إغلاق القائمة"
        />
      )}

      <aside
        className={`bg-[#121d31] text-white flex flex-col shrink-0 z-50 h-screen sticky top-0 transition-all duration-200 overflow-hidden
          ${open ? 'w-64' : 'w-0'}
          max-md:fixed max-md:top-0 max-md:right-0`}
      >
        <div className="relative px-10 pt-5 pb-4 border-b border-white/10">
          <img src="/logo-white.png" alt="نظام العملاء" className="h-11 mx-auto object-contain" />
          <button onClick={() => setOpen(false)} className="absolute top-3 left-3 text-blue-100 hover:text-white" aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {links.map((link) => {
            const Icon = link.icon
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => {
                  if (window.innerWidth < 768) setOpen(false)
                }}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  active ? 'bg-primary-700 text-white' : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                <Icon size={18} />
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button
            onClick={logout}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-blue-100 hover:bg-white/10 w-full"
          >
            <LogOut size={18} />
            تسجيل الخروج
          </button>
        </div>
      </aside>
    </>
  )
}
