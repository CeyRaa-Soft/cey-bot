'use client'

import React, { useState } from 'react'
import { Bot, Lock, Mail } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { Button, Card } from '@/components/ui/primitives'

export default function LoginPage() {
  const { login } = useAuth()
  const [email, setEmail] = useState('info.ceyraa@gmail.com')
  const [password, setPassword] = useState('Admin@123')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
    } catch (err: any) {
      setError(err?.message || 'Sign in failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 p-4">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md">
            <Bot className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Cey-Bot Sales AI & CRM</h1>
          <p className="mt-1 text-xs text-slate-500">
            WhatsApp Sales Automation Platform integrated with CeyRaa
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                placeholder="info.ceyraa@gmail.com"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                placeholder="••••••••"
              />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full py-2.5">
            {submitting ? 'Signing in...' : 'Sign in to Dashboard'}
          </Button>
        </form>
        <div className="mt-6 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-500">
          <p className="font-semibold text-slate-700">Seeded Demo Accounts:</p>
          <p>Admin: info.ceyraa@gmail.com / Admin@123</p>
          <p>Agent: sales@ceyraa.lk / Agent@123</p>
        </div>
      </Card>
    </div>
  )
}
