import type { Metadata, Viewport } from 'next'
import { PwaRegister } from '@/components/pwa-register'
import './globals.css'

export const metadata: Metadata = {
  title: 'Ecolimpieza | Gestión comercial',
  description: 'Panel de gestión para ventas, inventario, caja y clientes de Ecolimpieza',
  icons: {
    icon: '/icon-192.png',
    apple: '/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Ecolimpieza',
    statusBarStyle: 'default',
  },
}

export const viewport: Viewport = { themeColor: '#073B91', width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  )
}
