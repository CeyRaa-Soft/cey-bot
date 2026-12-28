'use client'

import React, { useEffect, useState } from 'react'
import { Clock, Pause, Play, Plus, Send, Trash2, X } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { Button, Card, EmptyState, LeadStatusBadge, PageHeader } from '@/components/ui/primitives'

export default function FollowUpsPage() {
  const [tab, setTab] = useState<'upcoming' | 'overdue' | 'history' | 'rules'>('upcoming')
  const [jobs, setJobs] = useState<any[]>([])
  const [rules, setRules] = useState<any[]>([])
  const [summary, setSummary] = useState<any>({
    upcoming: 0,
    overdue: 0,
    sent: 0,
    convertedAfterFollowup: 0,
    conversionRate: 0
  })
  const [loading, setLoading] = useState(true)

  // New rule form
  const [showNewRule, setShowNewRule] = useState(false)
  const [ruleName, setRuleName] = useState('')
  const [triggerEvent, setTriggerEvent] = useState('INTERESTED_NO_ORDER')
  const [delayMinutes, setDelayMinutes] = useState(180)
  const [maxAttempts, setMaxAttempts] = useState(2)
  const [messageTemplate, setMessageTemplate] = useState(
    'Hi {{customer_name}}, just checking in about {{product_name}}! Let us know if you would like to reserve your size.'
  )
  const [waTemplateName, setWaTemplateName] = useState('ceyraa_interest_checkin')

  const loadData = async () => {
    setLoading(true)
    try {
      const filter = tab === 'rules' ? 'all' : tab
      const res = await apiFetch<any>(`/api/followups?filter=${filter}`)
      setJobs(res.jobs || [])
      setRules(res.rules || [])
      setSummary(res.summary || summary)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [tab])

  const triggerNow = async (id: string) => {
    await apiFetch(`/api/followups/${id}/trigger-now`, { method: 'POST' })
    await loadData()
  }

  const pauseJob = async (id: string) => {
    await apiFetch(`/api/followups/${id}/pause`, { method: 'POST' })
    await loadData()
  }

  const cancelJob = async (id: string) => {
    await apiFetch(`/api/followups/${id}/cancel`, { method: 'POST' })
    await loadData()
  }

  const createRule = async (e: React.FormEvent) => {
    e.preventDefault()
    await apiFetch('/api/followups/rules', {
      method: 'POST',
      body: JSON.stringify({
        name: ruleName,
        triggerEvent,
        delayMinutes: Number(delayMinutes),
        maxAttempts: Number(maxAttempts),
        messageTemplate,
        waTemplateName: waTemplateName.trim() || null,
        isActive: true
      })
    })
    setShowNewRule(false)
    setRuleName('')
    await loadData()
  }

  const toggleRule = async (r: any) => {
    await apiFetch(`/api/followups/rules/${r.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: !r.isActive })
    })
    await loadData()
  }

  const deleteRule = async (id: string) => {
    if (!confirm('Delete this follow-up rule?')) return
    await apiFetch(`/api/followups/rules/${id}`, { method: 'DELETE' })
    await loadData()
  }

  const runDueNow = async () => {
    await apiFetch('/api/bot/followups/process-due')
    await loadData()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Automated Follow-up Engine"
        subtitle="MongoDB-backed follow-ups powered by Vercel Cron, respecting Meta's 24-hour window and approved templates"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={runDueNow}>
              <Play className="h-3.5 w-3.5" /> Process Due Now
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setTab('rules')
                setShowNewRule(true)
              }}
            >
              <Plus className="h-4 w-4" /> New Follow-up Rule
            </Button>
          </div>
        }
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">Upcoming</p>
          <p className="mt-1 text-2xl font-bold text-indigo-700">{summary.upcoming}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Overdue</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{summary.overdue}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Follow-ups Sent</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{summary.sent}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Follow-up Conversion</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{summary.conversionRate}%</p>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
        {(
          [
            ['upcoming', 'Upcoming'],
            ['overdue', 'Overdue'],
            ['history', 'History'],
            ['rules', `Rules (${rules.length})`]
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === key
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'rules' ? (
        <div className="space-y-4">
          {showNewRule && (
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-slate-900">Create Follow-up Rule</h3>
              <form onSubmit={createRule} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium">Rule Name *</label>
                  <input
                    required
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    placeholder="e.g. Size Chart Follow-up (2h)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Trigger Event</label>
                  <select
                    value={triggerEvent}
                    onChange={(e) => setTriggerEvent(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="NO_REPLY_AFTER_SIZE_CHART">No reply after Size Chart</option>
                    <option value="NO_REPLY_AFTER_PHOTOS">No reply after Product Photos</option>
                    <option value="INTERESTED_NO_ORDER">Interested but no order</option>
                    <option value="INCOMPLETE_ORDER">Incomplete order details</option>
                    <option value="GENERAL_INACTIVITY">General inactivity</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Delay (Minutes)</label>
                  <input
                    type="number"
                    min={5}
                    value={delayMinutes}
                    onChange={(e) => setDelayMinutes(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Approved Meta Template (outside 24h window)
                  </label>
                  <input
                    value={waTemplateName}
                    onChange={(e) => setWaTemplateName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium">
                    Message Template (supports {'{{customer_name}}'} and {'{{product_name}}'})
                  </label>
                  <textarea
                    rows={2}
                    value={messageTemplate}
                    onChange={(e) => setMessageTemplate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="md:col-span-2 flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setShowNewRule(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Save Rule</Button>
                </div>
              </form>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {rules.map((r) => (
              <Card key={r.id} className="p-5 space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{r.name}</h3>
                    <p className="text-xs text-indigo-600 font-medium">
                      Trigger: {r.triggerEvent} · Delay: {r.delayMinutes}m · Max {r.maxAttempts}{' '}
                      attempts
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => toggleRule(r)}>
                      {r.isActive ? 'Disable' : 'Enable'}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteRule(r.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    </Button>
                  </div>
                </div>
                <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                  {r.messageTemplate}
                </p>
                {r.waTemplateName && (
                  <p className="text-[11px] text-slate-500">
                    24h+ Template: <code className="font-mono">{r.waTemplateName}</code>
                  </p>
                )}
              </Card>
            ))}
          </div>
        </div>
      ) : loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading follow-ups...</div>
      ) : jobs.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Clock className="h-6 w-6" />}
            title={`No ${tab} follow-ups`}
            description="Automated follow-ups are scheduled by BullMQ whenever interested customers stop responding after viewing photos, size charts, or starting an order."
          />
        </Card>
      ) : (
        <>
          {/* Mobile Follow-up Cards */}
          <div className="space-y-3 md:hidden">
            {jobs.map((j) => (
              <Card key={j.id} className="p-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {j.customer?.name || j.customer?.phone}
                    </p>
                    <p className="text-slate-500">{j.customer?.phone}</p>
                  </div>
                  {j.lead?.status && <LeadStatusBadge status={j.lead.status} />}
                </div>
                <p className="font-medium text-slate-800">{j.rule?.name || 'Manual Follow-up'}</p>
                {j.messageContent && <p className="text-slate-600">{j.messageContent}</p>}
                {j.error && <p className="text-rose-600">{j.error}</p>}
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{new Date(j.scheduledFor).toLocaleString()}</span>
                  <span className="font-semibold text-slate-700">{j.status}</span>
                </div>
                {(j.status === 'SCHEDULED' || j.status === 'PAUSED') && (
                  <div className="flex gap-2 border-t border-slate-100 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => triggerNow(j.id)}
                    >
                      <Send className="h-3 w-3" /> Send Now
                    </Button>
                    {j.status === 'SCHEDULED' ? (
                      <Button size="sm" variant="ghost" onClick={() => pauseJob(j.id)}>
                        <Pause className="h-3.5 w-3.5" />
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => triggerNow(j.id)}>
                        <Play className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => cancelJob(j.id)}>
                      <X className="h-3.5 w-3.5 text-rose-600" />
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <Card className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Lead Status</th>
                  <th className="px-4 py-3">Rule / Trigger</th>
                  <th className="px-4 py-3">Scheduled For</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {j.customer?.name || j.customer?.phone}
                      </p>
                      <p className="text-xs text-slate-500">{j.customer?.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      {j.lead?.status && <LeadStatusBadge status={j.lead.status} />}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-slate-800">
                        {j.rule?.name || 'Manual Follow-up'}
                      </p>
                      {j.messageContent && (
                        <p className="mt-0.5 max-w-xs truncate text-slate-500">
                          {j.messageContent}
                        </p>
                      )}
                      {j.error && <p className="text-rose-600">{j.error}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(j.scheduledFor).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">{j.status}</td>
                    <td className="px-4 py-3 text-right">
                      {(j.status === 'SCHEDULED' || j.status === 'PAUSED') && (
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="outline" onClick={() => triggerNow(j.id)}>
                            <Send className="h-3 w-3" /> Send Now
                          </Button>
                          {j.status === 'SCHEDULED' ? (
                            <Button size="sm" variant="ghost" onClick={() => pauseJob(j.id)}>
                              <Pause className="h-3.5 w-3.5" />
                            </Button>
                          ) : (
                            <Button size="sm" variant="ghost" onClick={() => triggerNow(j.id)}>
                              <Play className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" onClick={() => cancelJob(j.id)}>
                            <X className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  )
}
