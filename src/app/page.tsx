'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import {
  ArrowRight,
  Bot,
  Clock,
  DollarSign,
  Link2,
  MessageSquare,
  ShoppingBag,
  TrendingUp,
  UserCheck,
  Users,
  XCircle
} from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { formatCurrency, LEAD_STATUS_META, LeadStatus } from '@/lib/types'
import { Button, Card, PageHeader } from '@/components/ui/primitives'

interface OverviewResponse {
  kpis: {
    totalLeads: number
    newLeadsToday: number
    interestedAndQualified: number
    pendingFollowUps: number
    ordersConfirmed: number
    lostLeads: number
    totalRevenue: number
    conversionRate: number
    aiHandledConversations: number
    humanHandledConversations: number
  }
  dailyTrend: Array<{ date: string; leads: number; orders: number; revenue: number }>
  statusBreakdown: Array<{ status: LeadStatus; count: number }>
}

export default function OverviewPage() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState<OverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const load = (showLoader: boolean) => {
      if (showLoader) setLoading(true)
      setError('')
      const to = new Date()
      const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000)
      apiFetch<OverviewResponse>(
        `/api/bot/analytics/overview?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`
      )
        .then((res) => {
          if (active) setData(res)
        })
        .catch((e) => {
          if (active) setError(e.message)
        })
        .finally(() => {
          if (active && showLoader) setLoading(false)
        })
    }
    load(true)
    const timer = setInterval(() => {
      if (!document.hidden) load(false)
    }, 10000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [days])

  const kpis = data?.kpis
  const aiVsHumanData = [
    { name: 'AI Handled', value: kpis?.aiHandledConversations || 0, color: '#4f46e5' },
    { name: 'Human Handled', value: kpis?.humanHandledConversations || 0, color: '#0ea5e9' }
  ]

  const statCards = [
    { label: 'Total Leads', value: kpis?.totalLeads ?? 0, icon: Users, accent: 'text-indigo-600 bg-indigo-50' },
    { label: 'New Leads Today', value: kpis?.newLeadsToday ?? 0, icon: TrendingUp, accent: 'text-sky-600 bg-sky-50' },
    { label: 'Interested & Qualified', value: kpis?.interestedAndQualified ?? 0, icon: UserCheck, accent: 'text-violet-600 bg-violet-50' },
    { label: 'Pending Follow-ups', value: kpis?.pendingFollowUps ?? 0, icon: Clock, accent: 'text-amber-600 bg-amber-50' },
    { label: 'Orders Confirmed', value: kpis?.ordersConfirmed ?? 0, icon: ShoppingBag, accent: 'text-emerald-600 bg-emerald-50' },
    { label: 'Total Sales Revenue', value: formatCurrency(kpis?.totalRevenue), icon: DollarSign, accent: 'text-emerald-700 bg-emerald-50' },
    { label: 'Conversion Rate', value: `${kpis?.conversionRate ?? 0}%`, icon: Bot, accent: 'text-indigo-700 bg-indigo-50' },
    { label: 'Lost Leads', value: kpis?.lostLeads ?? 0, icon: XCircle, accent: 'text-rose-600 bg-rose-50' }
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales & CRM Overview"
        subtitle="Real-time performance of your CeyRaa WhatsApp AI Sales Agent, ads, and order pipeline"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  className={`rounded-md px-2.5 sm:px-3 py-1.5 font-medium transition-colors ${
                    days === d
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
            <Link href="/ad-mappings">
              <Button variant="outline" size="sm">
                <Link2 className="h-3.5 w-3.5" /> Map Ad
              </Button>
            </Link>
            <Link href="/inbox">
              <Button size="sm">
                <MessageSquare className="h-3.5 w-3.5" /> Inbox
              </Button>
            </Link>
          </div>
        }
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.label} className="min-w-0 p-3.5 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-1.5 sm:mt-2 truncate text-lg sm:text-2xl font-bold text-slate-900">
                    {loading ? '—' : card.value}
                  </p>
                </div>
                <div className={`shrink-0 rounded-xl p-2 sm:p-2.5 ${card.accent}`}>
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <Card className="min-w-0 p-4 sm:p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Leads & Confirmed Orders Trend</h2>
              <p className="text-xs text-slate-500">Daily WhatsApp inquiries vs converted orders</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.dailyTrend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" allowDecimals={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="leads"
                  name="Leads"
                  stroke="#4f46e5"
                  fill="#c7d2fe"
                  fillOpacity={0.5}
                />
                <Area
                  type="monotone"
                  dataKey="orders"
                  name="Confirmed Orders"
                  stroke="#10b981"
                  fill="#a7f3d0"
                  fillOpacity={0.55}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="min-w-0 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-slate-900">AI vs Human Handling</h2>
          <p className="text-xs text-slate-500">Active conversation ownership split</p>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={aiVsHumanData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {aiVsHumanData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-lg bg-indigo-50 p-2.5">
              <p className="text-xs text-indigo-700">AI Handled</p>
              <p className="text-lg font-bold text-indigo-900">
                {kpis?.aiHandledConversations ?? 0}
              </p>
            </div>
            <div className="rounded-lg bg-sky-50 p-2.5">
              <p className="text-xs text-sky-700">Human Takeover</p>
              <p className="text-lg font-bold text-sky-900">
                {kpis?.humanHandledConversations ?? 0}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Funnel & Quick Actions */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <Card className="min-w-0 p-4 sm:p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900">Lead Pipeline Breakdown</h2>
          <p className="mb-4 text-xs text-slate-500">Distribution across all 9 CRM stages</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={(data?.statusBreakdown || []).map((s) => ({
                  name: LEAD_STATUS_META[s.status]?.label || s.status,
                  count: s.count
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={55} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Leads" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Quick Operations</h2>
            <p className="mt-1 text-xs text-slate-500">
              Jump straight into daily sales operations
            </p>
            <div className="mt-4 space-y-2.5">
              {[
                {
                  href: '/ad-mappings',
                  title: 'Map Facebook/IG Ad to CeyRaa Design',
                  desc: 'Link your Meta Ad ID directly to a live CeyRaa product',
                  icon: Link2
                },
                {
                  href: '/inbox',
                  title: 'Open WhatsApp Sales Inbox',
                  desc: 'Monitor AI chats, approve suggestions, or take over',
                  icon: MessageSquare
                },
                {
                  href: '/followups',
                  title: 'Review Scheduled Follow-ups',
                  desc: 'Check overdue reminders & automated templates',
                  icon: Clock
                },
                {
                  href: '/orders',
                  title: 'Confirm Pending Orders',
                  desc: 'Sync AI-collected orders straight into CeyRaa backend',
                  icon: ShoppingBag
                }
              ].map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-slate-100 p-2 text-indigo-600">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                        <p className="text-[11px] text-slate-500">{item.desc}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </Link>
                )
              })}
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
