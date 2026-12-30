'use client'

import { useState } from 'react'
import { ClientRow, onlySaudiDigits } from '@/lib/phone'

export default function ClientFields({
  name,
  phone,
  clients,
  onName,
  onPhone,
}: {
  name: string
  phone: string
  clients: ClientRow[]
  onName: (value: string) => void
  onPhone: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const q = name.trim()
  const suggestions = clients.filter((c) => !q || c.name.includes(q)).slice(0, 8)

  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <label className="block relative">
        <span className="block text-sm font-medium mb-1.5 text-gray-700">اسم العميل *</span>
        <input
          value={name}
          onChange={(e) => onName(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          className="w-full px-4 py-3 rounded-xl"
          autoComplete="off"
        />
        {open && suggestions.length > 0 && (
          <ul className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-auto">
            {suggestions.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className="w-full text-right px-4 py-2.5 hover:bg-blue-50"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onName(c.name)
                    onPhone(onlySaudiDigits(c.phone || ''))
                    setOpen(false)
                  }}
                >
                  <span className="block font-medium text-primary-900">{c.name}</span>
                  <span className="block text-xs text-gray-500">{c.phone || 'بدون رقم'}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </label>
      <label className="block">
        <span className="block text-sm font-medium mb-1.5 text-gray-700">رقم الجوال</span>
        <input
          value={phone}
          inputMode="numeric"
          maxLength={10}
          placeholder="05xxxxxxxx"
          onChange={(e) => onPhone(onlySaudiDigits(e.target.value))}
          className="w-full px-4 py-3 rounded-xl"
        />
        <span className="block text-xs text-gray-400 mt-1">10 أرقام، ويبدأ بـ 05</span>
      </label>
    </div>
  )
}
