'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function Navbar() {
  const pathname = usePathname()

  const links = [
    { href: '/dashboard', label: 'لوحة التحكم' },
    { href: '/clients', label: 'العملاء' },
    { href: '/kanban', label: 'الكانبان' },
    { href: '/backup', label: 'نسخة احتياطية' },
  ]

  return (
    <nav className="bg-white border-b border-burgundy-100 px-6 py-4">
      <div className="flex gap-6 items-center">
        <span className="font-semibold text-burgundy-900 text-lg">نظام العملاء</span>
        <div className="flex gap-4 mr-auto">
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
