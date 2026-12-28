'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Kanban, MessageSquare, Search, Table as TableIcon, Users } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { ALL_LEAD_STATUSES, formatRelativeTime, LEAD_STATUS_META } from '@/lib/types'
import { Button, Card, EmptyState, LeadStatusBadge, PageHeader } from '@/components/ui/primitives'

export default function LeadsPage() {
  const [view, setView] = useState<'table' | 'kanban'>('table')
  const [leads, setLeads] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [productFilter, setProductFilter] = useState('')
  const [sortBy, setSortBy] = useState<'lastInteractionAt' | 'priority'>('lastInteractionAt')
  const [loading, setLoading] = useState(true)

  const loadLeads = async (showLoader = false) => {
    if (showLoader) setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (statusFilter) params.set('status', statusFilter)
    if (productFilter) params.set('product', productFilter)
    params.set('sortBy', sortBy)

    try {
      const list = await apiFetch<any[]>(`/api/bot/leads?${params.toString()}`)
      setLeads(list)
    } finally {
      if (showLoader) setLoading(false)
    }
  }

  useEffect(() => {
    loadLeads(true)
    const timer = setInterval(() => {
      if (!document.hidden) loadLeads(false).catch(() => undefined)
    }, 10000)
    return () => clearInterval(timer)
  }, [search, statusFilter, productFilter, sortBy])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leads & Auto-Pipeline"
        subtitle="Automatically classified by AI from WhatsApp chat behavior — zero manual status updates needed"
        actions={
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
            <button
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium ${
                view === 'table' ? 'bg-indigo-600 text-white' : 'text-slate-600'
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" /> Table
            </button>
            <button
              onClick={() => setView('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium ${
                view === 'kanban' ? 'bg-indigo-600 text-white' : 'text-slate-600'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Pipeline
            </button>
          </div>
        }
      />

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, campaign..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Auto Statuses</option>
            {ALL_LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {LEAD_STATUS_META[s].label}
              </option>
            ))}
          </select>
          <input
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            placeholder="Filter by product name/code..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="lastInteractionAt">Sort: Latest Interaction</option>
            <option value="priority">Sort: Highest Buying Intent</option>
          </select>
        </div>
      </Card>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading leads...</div>
      ) : leads.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No leads yet"
            description="Leads are automatically created and scored whenever a customer messages your WhatsApp Business number."
          />
        </Card>
      ) : view === 'table' ? (
        <>
          {/* Mobile Lead Cards */}
          <div className="space-y-3 md:hidden">
            {leads.map((l) => {
              const products = Array.isArray(l.interestedProducts) ? l.interestedProducts : []
              const topProduct = products[0]?.name || products[0]?.code || l.adMapping?.primaryDesignName
              return (
                <Card key={l.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {l.customer?.name || l.customer?.phone}
                      </p>
                      <p className="text-xs text-slate-500">{l.customer?.phone}</p>
                    </div>
                    <LeadStatusBadge status={l.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">
                      Intent: {l.intentScore}%
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600">
                      {l.sourceType}
                    </span>
                    {topProduct && (
                      <span className="truncate font-medium text-indigo-700">{topProduct}</span>
                    )}
                  </div>
                  {l.intentSummary && (
                    <p className="text-[11px] text-slate-500">{l.intentSummary}</p>
                  )}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-400">
                    <span>{formatRelativeTime(l.lastInteractionAt)}</span>
                    <Link href="/inbox" className="font-semibold text-indigo-600 hover:underline">
                      Open Chat →
                    </Link>
                  </div>
                </Card>
              )
            })}
          </div>

          {/* Desktop Table */}
          <Card className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Source / Ad</th>
                  <th className="px-4 py-3">Interested Product</th>
                  <th className="px-4 py-3">Buying Intent</th>
                  <th className="px-4 py-3">Auto Status</th>
                  <th className="px-4 py-3">Last Active</th>
                  <th className="px-4 py-3 text-right">Chat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.map((l) => {
                  const products = Array.isArray(l.interestedProducts) ? l.interestedProducts : []
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {l.customer?.name || l.customer?.phone}
                        </p>
                        <p className="text-xs text-slate-500">{l.customer?.phone}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-medium text-slate-700">{l.sourceType}</span>
                        {l.campaignName && <p className="text-slate-500">{l.campaignName}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {products[0] ? (
                          <span className="font-medium text-indigo-700">
                            {products[0].name || products[0].code}
                          </span>
                        ) : l.adMapping ? (
                          <span className="font-medium text-indigo-700">
                            {l.adMapping.primaryDesignName}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                        {l.requestedSizes?.length > 0 && (
                          <p className="text-[11px] text-slate-500">
                            Sizes: {l.requestedSizes.join(', ')}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800">{l.intentScore}%</span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium">
                            {l.priority}
                          </span>
                        </div>
                        {l.intentSummary && (
                          <p className="text-[10px] text-slate-400">{l.intentSummary}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <LeadStatusBadge status={l.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatRelativeTime(l.lastInteractionAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href="/inbox">
                          <Button size="sm" variant="ghost">
                            <MessageSquare className="h-4 w-4" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>
        </>
      ) : (
        /* AUTO-MANAGED READ-ONLY PIPELINE VIEW */
        <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-4">
          {ALL_LEAD_STATUSES.map((status) => {
            const colLeads = leads.filter((l) => l.status === status)
            const meta = LEAD_STATUS_META[status]
            return (
              <div
                key={status}
                className="flex w-[82vw] sm:w-72 shrink-0 flex-col rounded-xl border border-slate-200 bg-slate-100/70"
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3.5 py-2.5 rounded-t-xl">
                  <LeadStatusBadge status={status} />
                  <span className="text-xs font-bold text-slate-500">{colLeads.length}</span>
                </div>
                <div className="flex-1 space-y-2.5 p-2.5 min-h-[300px]">
                  {colLeads.map((l) => (
                    <Card key={l.id} className="p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {l.customer?.name || l.customer?.phone}
                          </p>
                          <p className="text-[11px] text-slate-500">{l.customer?.phone}</p>
                        </div>
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                          {l.intentScore}%
                        </span>
                      </div>
                      {l.adMapping && (
                        <p className="text-xs text-indigo-600 font-medium">
                          {l.adMapping.primaryDesignName} ({l.adMapping.primaryDesignCode})
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px] text-slate-400">
                        <span>{l.intentSummary || l.sourceType}</span>
                        <Link href="/inbox" className="font-semibold text-indigo-600 hover:underline">
                          Open Chat →
                        </Link>
                      </div>
                    </Card>
                  ))}
                  {colLeads.length === 0 && (
                    <p className="py-8 text-center text-xs text-slate-400">
                      No {meta.label.toLowerCase()} leads
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
