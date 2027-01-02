import './globals.css'
import type { Metadata } from 'next'
import { IBM_Plex_Sans_Arabic } from 'next/font/google'
import Navbar from '@/components/Navbar'

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
})

export const metadata: Metadata = {
  title: 'نظام إدارة العملاء',
  description: 'نظام إدارة عملاء وطلبات لمصمم جرافيك',
  icons: { icon: '/logo-color.png' },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${arabic.className} min-h-screen bg-gray-50`}>
        <div className="min-h-screen flex flex-col md:flex-row">
          <Navbar />
          <main className="flex-1 min-w-0 min-h-screen">{children}</main>
        </div>
      </body>
    </html>
  )
}
