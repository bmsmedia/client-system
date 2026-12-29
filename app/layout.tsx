import './globals.css'
import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'

export const metadata: Metadata = {
  title: 'نظام إدارة العملاء',
  description: 'نظام إدارة عملاء وطلبات لمصمم جرافيك',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-burgundy-50">
        <Navbar />
        <main>{children}</main>
      </body>
    </html>
  )
}
