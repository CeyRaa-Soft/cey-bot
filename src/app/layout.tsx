import type { Metadata } from 'next'
import './globals.css'
import { AuthProvider } from '@/lib/auth-context'
import { AppShell } from '@/components/layout/AppShell'

export const metadata: Metadata = {
  title: 'Cey-Bot | AI WhatsApp Sales Agent & CRM for CeyRaa',
  description: 'AI-powered WhatsApp Sales Automation, Ad-to-Product Mapping, and CRM for CeyRaa'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  )
}
