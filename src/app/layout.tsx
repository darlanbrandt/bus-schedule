// Layout raiz: fonte Geist, metadados e cor da barra do navegador.
import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { ServiceWorkerRegister } from '@/components/service-worker-register'
import './globals.css'

export const metadata: Metadata = {
  title: 'Próximo ônibus · TICEN',
  description: 'Próximos ônibus saindo do TICEN nos próximos 30 minutos.',
  applicationName: 'Ônibus',
  // Modo app no iPhone também (no Android quem cuida disso é o manifest).
  appleWebApp: { capable: true, title: 'Ônibus', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafafa' },
    { media: '(prefers-color-scheme: dark)', color: '#09090b' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={GeistSans.variable}>
      <body className="font-sans">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  )
}
