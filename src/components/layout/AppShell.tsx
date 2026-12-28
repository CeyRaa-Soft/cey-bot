'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import {
  BarChart3,
  Bell,
  BellOff,
  Bot,
  Clock,
  ExternalLink,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  ShoppingBag,
  Users,
  X
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { apiFetch, buildAdminHubSsoUrl } from '@/lib/api'
import {
  disablePhonePushNotifications,
  enablePhonePushNotifications,
  getCurrentPushSubscription,
  isPushSupported,
  registerPwaServiceWorker
} from '@/lib/push'

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/inbox', label: 'WhatsApp Inbox', icon: MessageSquare },
  { href: '/leads', label: 'Leads & Pipeline', icon: Users },
  { href: '/ad-mappings', label: 'Ad-to-Product Map', icon: Link2 },
  { href: '/followups', label: 'Follow-ups', icon: Clock },
  { href: '/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings }
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user, loading, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [ceyraaOnline, setCeyraaOnline] = useState<boolean | null>(null)
  const [waConfigured, setWaConfigured] = useState<boolean | null>(null)
  const [pushActive, setPushActive] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const [pushMessage, setPushMessage] = useState('')

  useEffect(() => {
    registerPwaServiceWorker().then(async () => {
      if (isPushSupported()) {
        const sub = await getCurrentPushSubscription()
        setPushActive(Boolean(sub))
      }
    })
  }, [])

  const togglePushAlerts = async () => {
    setPushBusy(true)
    setPushMessage('')
    try {
      if (pushActive) {
        await disablePhonePushNotifications()
        setPushActive(false)
      } else {
        const res = await enablePhonePushNotifications()
        if (res.ok) {
          setPushActive(true)
        } else if (res.error) {
          setPushMessage(res.error)
        }
      }
    } finally {
      setPushBusy(false)
    }
  }

  useEffect(() => {
    if (!user) return
    apiFetch<{ reachable: boolean }>('/api/products/health')
      .then((r) => setCeyraaOnline(r.reachable))
      .catch(() => setCeyraaOnline(false))
    apiFetch<{ configured: boolean }>('/api/whatsapp/status')
      .then((r) => setWaConfigured(r.configured))
      .catch(() => setWaConfigured(false))
  }, [user])

  if (pathname === '/login') {
    return <>{children}</>
  }

  if (loading || !user) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-slate-600">
          <Bot className="h-6 w-6 animate-pulse text-indigo-600" />
          <span className="text-sm font-medium">Loading Cey-Bot CRM...</span>
        </div>
      </div>
    )
  }

  const isInbox = pathname === '/inbox'

  return (
    <div
      className={clsx(
        'flex w-full max-w-full overflow-x-hidden bg-slate-50',
        isInbox ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
      )}
    >
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-slate-900">Cey-Bot</p>
              <p className="text-[11px] font-medium text-slate-500">CeyRaa Sales AI & CRM</p>
            </div>
          </Link>
          <button
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={clsx(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <Icon className={clsx('h-4 w-4', active ? 'text-indigo-600' : 'text-slate-400')} />
                {item.label}
              </Link>
            )
          })}

          <div className="pt-3 mt-3 border-t border-slate-100">
            <a
              href={buildAdminHubSsoUrl('/customer-orders')}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
            >
              <span className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4" />
                Open Admin Hub
              </span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </nav>

        {/* Phone Push Alerts Toggle (PWA) */}
        <div className="border-t border-slate-100 px-3 py-2.5">
          <button
            onClick={togglePushAlerts}
            disabled={pushBusy}
            className={clsx(
              'flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
              pushActive
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            )}
          >
            {pushActive ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
            {pushBusy ? 'Updating...' : pushActive ? 'Phone Alerts ON' : 'Enable Phone Alerts'}
          </button>
          {pushMessage && <p className="mt-1.5 text-[10px] text-rose-600">{pushMessage}</p>}
        </div>

        {/* Integration Health Strip */}
        <div className="border-t border-slate-100 px-4 py-3 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">CeyRaa API</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className={clsx(
                  'h-2 w-2 rounded-full',
                  ceyraaOnline === null
                    ? 'bg-slate-300'
                    : ceyraaOnline
                      ? 'bg-emerald-500'
                      : 'bg-amber-500'
                )}
              />
              {ceyraaOnline === null ? 'Checking' : ceyraaOnline ? 'Connected' : 'Offline'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">WhatsApp API</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className={clsx(
                  'h-2 w-2 rounded-full',
                  waConfigured === null
                    ? 'bg-slate-300'
                    : waConfigured
                      ? 'bg-emerald-500'
                      : 'bg-sky-500'
                )}
              />
              {waConfigured === null ? 'Checking' : waConfigured ? 'Live' : 'Sim Mode'}
            </span>
          </div>
        </div>

        {/* User footer */}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.role}</p>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={clsx('flex min-w-0 flex-1 flex-col', isInbox && 'h-full overflow-hidden')}>
        <header className="safe-top sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-3 backdrop-blur lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="truncate text-sm font-bold text-slate-900">Cey-Bot · CeyRaa</span>
          <button
            onClick={togglePushAlerts}
            disabled={pushBusy}
            title={pushActive ? 'Phone Alerts ON' : 'Enable Phone Alerts'}
            className={clsx(
              'rounded-lg p-2',
              pushActive ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'
            )}
          >
            {pushActive ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          </button>
        </header>

        <main
          className={clsx(
            'min-w-0 flex-1',
            isInbox ? 'overflow-hidden p-0' : 'p-3.5 sm:p-6 lg:p-8 safe-bottom'
          )}
        >
          {children}
        </main>
      </div>
    </div>
  )
}
