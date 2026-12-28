'use client'

import React, { useEffect, useState } from 'react'
import { CheckCircle2, Database, Plus, Save, Trash2 } from 'lucide-react'
import { apiFetch, getApiBaseUrl } from '@/lib/api'
import { Button, Card, PageHeader } from '@/components/ui/primitives'

type SettingsTab = 'ai' | 'policies' | 'kb' | 'templates' | 'team' | 'audit'

export default function SettingsPage() {
  const [tab, setTab] = useState<SettingsTab>('ai')
  const [notice, setNotice] = useState('')

  const [aiCfg, setAiCfg] = useState<any>(null)
  const [aiApiKey, setAiApiKey] = useState('')
  const [escalationText, setEscalationText] = useState('')
  const [ignoredPhonesText, setIgnoredPhonesText] = useState('')
  const [connTest, setConnTest] = useState<any>(null)

  const [kbEntries, setKbEntries] = useState<any[]>([])
  const [kbTitle, setKbTitle] = useState('')
  const [kbCategory, setKbCategory] = useState('FAQ')
  const [kbContent, setKbContent] = useState('')

  const [templates, setTemplates] = useState<any[]>([])
  const [tplName, setTplName] = useState('')
  const [tplBody, setTplBody] = useState('')
  const [waStatus, setWaStatus] = useState<any>(null)

  const [users, setUsers] = useState<any[]>([])
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserName, setNewUserName] = useState('')
  const [newUserPass, setNewUserPass] = useState('')
  const [newUserRole, setNewUserRole] = useState('AGENT')

  const [auditLogs, setAuditLogs] = useState<any[]>([])

  const loadAll = async () => {
    const [ai, kb, tpls, wa, usrs] = await Promise.all([
      apiFetch('/api/bot/settings/ai').catch(() => null),
      apiFetch('/api/bot/settings/knowledge-base').catch(() => []),
      apiFetch('/api/bot/settings/templates').catch(() => []),
      apiFetch('/api/bot/whatsapp/status').catch(() => null),
      apiFetch('/api/bot/auth/users').catch(() => [])
    ])
    setAiCfg(ai)
    setEscalationText((ai?.escalationKeywords || []).join(', '))
    setIgnoredPhonesText((ai?.ignoredPhones || []).join(', '))
    setKbEntries(kb || [])
    setTemplates(tpls || [])
    setWaStatus(wa)
    setUsers(usrs || [])

    apiFetch('/api/bot/settings/audit-logs')
      .then(setAuditLogs)
      .catch(() => undefined)
  }

  useEffect(() => {
    loadAll()
  }, [])

  const saveAiSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setNotice('')
    await apiFetch('/api/bot/settings/ai', {
      method: 'PUT',
      body: JSON.stringify({
        provider: aiCfg.provider,
        model: aiCfg.model,
        ...(aiApiKey.trim() ? { apiKey: aiApiKey.trim() } : {}),
        temperature: Number(aiCfg.temperature),
        maxTokens: Number(aiCfg.maxTokens),
        brandName: aiCfg.brandName,
        brandPersonality: aiCfg.brandPersonality,
        responseTone: aiCfg.responseTone,
        systemPrompt: aiCfg.systemPrompt,
        autoSendAiReplies: aiCfg.autoSendAiReplies,
        maxFollowupAttempts: Number(aiCfg.maxFollowupAttempts),
        businessHoursEnabled: aiCfg.businessHoursEnabled,
        afterHoursMessage: aiCfg.afterHoursMessage,
        handoverMessage: aiCfg.handoverMessage,
        deliveryPolicyText: aiCfg.deliveryPolicyText,
        returnPolicyText: aiCfg.returnPolicyText,
        defaultDeliveryCost: Number(aiCfg.defaultDeliveryCost ?? 400),
        escalationKeywords: escalationText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        ignoredPhones: ignoredPhonesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      })
    })
    setAiApiKey('')
    setNotice('Settings saved to shared CeyRaa MongoDB!')
    await loadAll()
  }

  const testInventoryConnection = async () => {
    const res = await apiFetch('/api/bot/products/health')
    setConnTest(res)
  }

  const addKbEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    await apiFetch('/api/bot/settings/knowledge-base', {
      method: 'POST',
      body: JSON.stringify({ category: kbCategory, title: kbTitle, content: kbContent })
    })
    setKbTitle('')
    setKbContent('')
    await loadAll()
  }

  const addTemplate = async (e: React.FormEvent) => {
    e.preventDefault()
    await apiFetch('/api/bot/settings/templates', {
      method: 'POST',
      body: JSON.stringify({ name: tplName, bodyText: tplBody })
    })
    setTplName('')
    setTplBody('')
    await loadAll()
  }

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault()
    await apiFetch('/api/bot/auth/users', {
      method: 'POST',
      body: JSON.stringify({
        email: newUserEmail,
        name: newUserName,
        password: newUserPass,
        role: newUserRole
      })
    })
    setNewUserEmail('')
    setNewUserName('')
    setNewUserPass('')
    await loadAll()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Knowledge Management"
        subtitle="Configure AI providers, brand personality, delivery/return policies, FAQs, WhatsApp templates, and team access on CeyRaa-backend"
      />

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
        {(
          [
            ['ai', 'AI Agent'],
            ['policies', 'Inventory & Policies'],
            ['kb', 'Knowledge Base'],
            ['templates', 'WhatsApp'],
            ['team', 'Team'],
            ['audit', 'Audit Logs']
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === k ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: AI AGENT SETTINGS */}
      {tab === 'ai' && aiCfg && (
        <Card className="p-4 sm:p-6">
          <form onSubmit={saveAiSettings} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium">AI Provider</label>
                <select
                  value={aiCfg.provider}
                  onChange={(e) => setAiCfg({ ...aiCfg, provider: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="GEMINI">Google Gemini</option>
                  <option value="OPENAI">OpenAI</option>
                  <option value="ANTHROPIC">Anthropic Claude</option>
                  <option value="MOCK">Catalog Fallback (No Key Needed)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Model Name</label>
                <input
                  value={aiCfg.model}
                  onChange={(e) => setAiCfg({ ...aiCfg, model: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  API Key ({aiCfg.hasApiKey ? 'Stored encrypted ✓' : 'Using Vercel env'})
                </label>
                <input
                  type="password"
                  value={aiApiKey}
                  onChange={(e) => setAiApiKey(e.target.value)}
                  placeholder="Enter key to store encrypted..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Brand Name</label>
                <input
                  value={aiCfg.brandName}
                  onChange={(e) => setAiCfg({ ...aiCfg, brandName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Response Tone</label>
                <input
                  value={aiCfg.responseTone}
                  onChange={(e) => setAiCfg({ ...aiCfg, responseTone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Max Automated Follow-ups</label>
                <input
                  type="number"
                  value={aiCfg.maxFollowupAttempts}
                  onChange={(e) =>
                    setAiCfg({ ...aiCfg, maxFollowupAttempts: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">System Instructions & Brand Rules</label>
              <textarea
                rows={7}
                value={aiCfg.systemPrompt}
                onChange={(e) => setAiCfg({ ...aiCfg, systemPrompt: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Escalation Keywords (comma-separated)
                </label>
                <input
                  value={escalationText}
                  onChange={(e) => setEscalationText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Human Handover Message</label>
                <input
                  value={aiCfg.handoverMessage || ''}
                  onChange={(e) => setAiCfg({ ...aiCfg, handoverMessage: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Ignored Phone Numbers — Personal / Team / Fabric & Garment Suppliers (comma-separated)
              </label>
              <input
                value={ignoredPhonesText}
                onChange={(e) => setIgnoredPhonesText(e.target.value)}
                placeholder="e.g. 0783867799, 0771234567 (AI stays silent unless they click a paid Ad)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div className="flex flex-col gap-3 pt-2 text-sm sm:flex-row sm:items-center sm:gap-6">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(aiCfg.autoSendAiReplies)}
                  onChange={(e) => setAiCfg({ ...aiCfg, autoSendAiReplies: e.target.checked })}
                />
                Auto-send AI replies on WhatsApp
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(aiCfg.businessHoursEnabled)}
                  onChange={(e) => setAiCfg({ ...aiCfg, businessHoursEnabled: e.target.checked })}
                />
                Enable Business Hours notice
              </label>
            </div>

            <div className="flex justify-end">
              <Button type="submit">
                <Save className="h-4 w-4" /> Save AI Settings
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* TAB 2: CEYRAA SHARED DB & STORE POLICIES */}
      {tab === 'policies' && aiCfg && (
        <Card className="p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3.5 sm:p-4">
            <div className="flex min-w-0 items-start gap-3">
              <Database className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900">
                  Direct Shared CeyRaa MongoDB Connection
                </h2>
                <p className="break-words text-xs text-slate-600">
                  API Base: <code className="break-all font-mono">{getApiBaseUrl()}</code> · Reads
                  live designs, variants, stock, and writes orders directly into CeyRaa&apos;s{' '}
                  <code>customer_orders</code> collection.
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={testInventoryConnection}>
              Test Live Inventory
            </Button>
          </div>

          {connTest && (
            <div
              className={`rounded-lg p-3 text-xs font-medium ${
                connTest.reachable
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {connTest.reachable
                ? `Connected directly to CeyRaa MongoDB (${connTest.latencyMs}ms) — Found ${connTest.designCount} designs & ${connTest.categoryCount} categories.`
                : `Connection error: ${connTest.error}`}
            </div>
          )}

          <form onSubmit={saveAiSettings} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium">
                Default Islandwide Delivery Cost (LKR)
              </label>
              <input
                type="number"
                value={aiCfg.defaultDeliveryCost ?? 400}
                onChange={(e) =>
                  setAiCfg({ ...aiCfg, defaultDeliveryCost: Number(e.target.value) })
                }
                className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Delivery Policy (used by AI Sales Agent)
              </label>
              <textarea
                rows={3}
                value={aiCfg.deliveryPolicyText || ''}
                onChange={(e) => setAiCfg({ ...aiCfg, deliveryPolicyText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Return / Size Exchange Policy
              </label>
              <textarea
                rows={3}
                value={aiCfg.returnPolicyText || ''}
                onChange={(e) => setAiCfg({ ...aiCfg, returnPolicyText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit">
                <Save className="h-4 w-4" /> Save Policies
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* TAB 3: KNOWLEDGE BASE */}
      {tab === 'kb' && (
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-900">Add Business Knowledge / FAQ</h3>
            <form onSubmit={addKbEntry} className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <select
                value={kbCategory}
                onChange={(e) => setKbCategory(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="FAQ">FAQ</option>
                <option value="POLICY">Policy</option>
                <option value="DELIVERY">Delivery</option>
                <option value="SIZING">Sizing</option>
                <option value="PROMOTION">Promotion</option>
                <option value="SCRIPT">Sales Script</option>
              </select>
              <input
                required
                value={kbTitle}
                onChange={(e) => setKbTitle(e.target.value)}
                placeholder="Title..."
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
              />
              <textarea
                required
                rows={2}
                value={kbContent}
                onChange={(e) => setKbContent(e.target.value)}
                placeholder="Exact policy, FAQ answer, or instruction for the AI..."
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-3"
              />
              <div className="md:col-span-3 flex justify-end">
                <Button type="submit" size="sm">
                  <Plus className="h-4 w-4" /> Add Knowledge Entry
                </Button>
              </div>
            </form>
          </Card>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {kbEntries.map((k) => (
              <Card key={k.id} className="p-4 space-y-1.5">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                      {k.category}
                    </span>
                    <h4 className="mt-1 text-sm font-bold text-slate-900">{k.title}</h4>
                  </div>
                  <button
                    onClick={async () => {
                      await apiFetch(`/api/bot/settings/knowledge-base/${k.id}`, {
                        method: 'DELETE'
                      })
                      await loadAll()
                    }}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-600">{k.content}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: WHATSAPP & TEMPLATES */}
      {tab === 'templates' && (
        <div className="space-y-4">
          <Card className="p-4 sm:p-5 text-xs space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              Meta WhatsApp Webhook (Hosted on CeyRaa-backend)
            </h3>
            <p className="break-all">
              Webhook Callback URL:{' '}
              <code className="rounded bg-slate-100 px-2 py-0.5 font-mono">
                {getApiBaseUrl()}/api/bot/whatsapp/webhook
              </code>
            </p>
            <p className="break-all">
              Follow-up Cron URL:{' '}
              <code className="rounded bg-slate-100 px-2 py-0.5 font-mono">
                {getApiBaseUrl()}/api/bot/followups/process-due
              </code>
            </p>
            <p>
              Cloud API Status:{' '}
              <strong>
                {waStatus?.configured
                  ? `Connected (${waStatus.apiVersion})`
                  : 'Simulation Mode (add WHATSAPP_PHONE_NUMBER_ID & WHATSAPP_ACCESS_TOKEN in CeyRaa-backend Vercel env)'}
              </strong>
            </p>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-900">
              Register Approved Meta Template
            </h3>
            <form onSubmit={addTemplate} className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <input
                required
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="template_name_lowercase"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
              <input
                required
                value={tplBody}
                onChange={(e) => setTplBody(e.target.value)}
                placeholder="Hi {{1}}, checking in on {{2}}..."
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
              />
              <div className="md:col-span-3 flex justify-end">
                <Button type="submit" size="sm">
                  <Plus className="h-4 w-4" /> Save Template
                </Button>
              </div>
            </form>
          </Card>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {templates.map((t) => (
              <Card key={t.id} className="p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <code className="font-mono font-bold text-indigo-700">{t.name}</code>
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {t.approvalStatus}
                  </span>
                </div>
                <p className="text-slate-600">{t.bodyText}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: TEAM & ROLES */}
      {tab === 'team' && (
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-900">Add Team Member</h3>
            <form onSubmit={addUser} className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <input
                required
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="Full Name"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                type="email"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                placeholder="Email"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                type="password"
                minLength={8}
                value={newUserPass}
                onChange={(e) => setNewUserPass(e.target.value)}
                placeholder="Password (min 8 chars)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 px-2 py-2 text-sm"
                >
                  <option value="AGENT">AGENT</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
                <Button type="submit">Add</Button>
              </div>
            </form>
          </Card>

          <Card className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Assigned Leads</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{u.name}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3 font-medium">{u.role}</td>
                    <td className="px-4 py-3">{u._count?.assignedLeads ?? 0}</td>
                    <td className="px-4 py-3">
                      {u.isActive ? (
                        <span className="text-emerald-700 font-semibold">Active</span>
                      ) : (
                        <span className="text-slate-400">Disabled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* TAB 6: AUDIT LOGS */}
      {tab === 'audit' && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2.5 text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 font-medium">{log.user?.name || 'System'}</td>
                  <td className="px-4 py-2.5 font-mono text-indigo-700">{log.action}</td>
                  <td className="px-4 py-2.5">{log.entityType}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                    {log.details ? JSON.stringify(log.details) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
