'use client'

import React, { useEffect, useState } from 'react'
import {
  Bot,
  Check,
  CheckCheck,
  Clock,
  Image as ImageIcon,
  Megaphone,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Search,
  Send,
  Sparkles,
  User
} from 'lucide-react'
import { apiFetch } from '@/lib/api'
import {
  ALL_LEAD_STATUSES,
  formatCurrency,
  formatRelativeTime,
  LEAD_STATUS_META,
  LeadStatus
} from '@/lib/types'
import { Button, EmptyState, LeadStatusBadge } from '@/components/ui/primitives'

export default function InboxPage() {
  const [conversations, setConversations] = useState<any[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeConv, setActiveConv] = useState<any | null>(null)
  const [search, setSearch] = useState('')
  const [filterMode, setFilterMode] = useState<'ALL' | 'AI' | 'HUMAN' | 'UNREAD'>('ALL')

  const [replyText, setReplyText] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [showImageInput, setShowImageInput] = useState(false)
  const [sending, setSending] = useState(false)

  // AI reply suggestion
  const [suggestion, setSuggestion] = useState<any | null>(null)
  const [loadingSuggestion, setLoadingSuggestion] = useState(false)

  // Notes
  const [noteInput, setNoteInput] = useState('')

  // Simulate inbound message modal
  const [showSimModal, setShowSimModal] = useState(false)
  const [simPhone, setSimPhone] = useState('94771234567')
  const [simName, setSimName] = useState('Kasuni Silva')
  const [simMsg, setSimMsg] = useState('Hi, meke price kiyada? M size thiyenawada?')
  const [simAdId, setSimAdId] = useState('')

  const loadConversations = async () => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (filterMode === 'AI' || filterMode === 'HUMAN') params.set('handlerMode', filterMode)
    if (filterMode === 'UNREAD') params.set('unreadOnly', 'true')
    const list = await apiFetch<any[]>(`/api/conversations?${params.toString()}`)
    setConversations(list)
    if (!selectedId && list.length > 0) {
      setSelectedId(list[0].id)
    }
  }

  const loadConversationDetail = async (id: string) => {
    const detail = await apiFetch<any>(`/api/conversations/${id}`)
    setActiveConv(detail)
    setSuggestion(null)
  }

  useEffect(() => {
    loadConversations()
  }, [search, filterMode])

  useEffect(() => {
    if (selectedId) loadConversationDetail(selectedId)
  }, [selectedId])

  const handleSendManualReply = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!activeConv || (!replyText.trim() && !imageUrl.trim())) return
    setSending(true)
    try {
      await apiFetch(`/api/conversations/${activeConv.id}/messages`, {
        method: 'POST',
        body: JSON.stringify(
          imageUrl.trim()
            ? {
                messageType: 'IMAGE',
                mediaUrl: imageUrl.trim(),
                mediaCaption: replyText.trim() || undefined
              }
            : { messageType: 'TEXT', content: replyText.trim() }
        )
      })
      setReplyText('')
      setImageUrl('')
      setShowImageInput(false)
      setSuggestion(null)
      await loadConversationDetail(activeConv.id)
      await loadConversations()
    } finally {
      setSending(false)
    }
  }

  const handleToggleAi = async () => {
    if (!activeConv) return
    await apiFetch(`/api/conversations/${activeConv.id}/ai-toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ aiEnabled: !activeConv.aiEnabled })
    })
    await loadConversationDetail(activeConv.id)
    await loadConversations()
  }

  const handleGenerateSuggestion = async () => {
    if (!activeConv) return
    setLoadingSuggestion(true)
    try {
      const res = await apiFetch(`/api/ai/conversations/${activeConv.id}/suggest`, {
        method: 'POST'
      })
      setSuggestion(res)
    } finally {
      setLoadingSuggestion(false)
    }
  }

  const handleLeadStatusChange = async (status: LeadStatus) => {
    if (!activeConv?.lead?.id) return
    await apiFetch(`/api/leads/${activeConv.lead.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    })
    await loadConversationDetail(activeConv.id)
    await loadConversations()
  }

  const handleAddNote = async () => {
    if (!activeConv?.lead?.id || !noteInput.trim()) return
    await apiFetch(`/api/leads/${activeConv.lead.id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ content: noteInput.trim() })
    })
    setNoteInput('')
    await loadConversationDetail(activeConv.id)
  }

  const handleSimulateInbound = async (e: React.FormEvent) => {
    e.preventDefault()
    await apiFetch('/api/whatsapp/simulate-inbound', {
      method: 'POST',
      body: JSON.stringify({
        phone: simPhone,
        customerName: simName,
        message: simMsg,
        adId: simAdId.trim() || undefined
      })
    })
    setShowSimModal(false)
    setTimeout(async () => {
      await loadConversations()
      if (selectedId) await loadConversationDetail(selectedId)
    }, 800)
  }

  const windowOpen =
    activeConv?.windowExpiresAt && new Date(activeConv.windowExpiresAt).getTime() > Date.now()

  return (
    <div className="flex h-[calc(100vh-3.5rem)] lg:h-screen bg-white">
      {/* LEFT PANE: Conversations List */}
      <div className="flex w-80 shrink-0 flex-col border-r border-slate-200">
        <div className="border-b border-slate-200 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">WhatsApp Inbox</h1>
            <Button size="sm" variant="outline" onClick={() => setShowSimModal(true)}>
              + Simulate
            </Button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px]">
            {(['ALL', 'UNREAD', 'AI', 'HUMAN'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterMode(tab)}
                className={`rounded-md py-1 font-medium ${
                  filterMode === tab ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {conversations.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-5 w-5" />}
              title="No conversations yet"
              description="Connect your Meta webhook or click '+ Simulate' to test an ad click conversation."
            />
          ) : (
            conversations.map((c) => {
              const selected = c.id === selectedId
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`flex w-full items-start gap-3 p-3.5 text-left transition-colors ${
                    selected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                    {(c.customer?.name || c.customer?.phone || '?').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {c.customer?.name || c.customer?.phone}
                      </p>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {formatRelativeTime(c.lastMessageAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {c.lastMessagePreview || 'No messages'}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-1">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          c.aiEnabled
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {c.aiEnabled ? <Bot className="h-2.5 w-2.5" /> : <User className="h-2.5 w-2.5" />}
                        {c.aiEnabled ? 'AI Active' : 'Human'}
                      </span>
                      {c.unreadCount > 0 && (
                        <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* MIDDLE PANE: Chat Stream */}
      <div className="flex min-w-0 flex-1 flex-col bg-slate-50">
        {!activeConv ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              icon={<MessageSquare className="h-6 w-6" />}
              title="Select a WhatsApp conversation"
              description="Choose a customer thread from the left to view messages, inspect AI decisions, or take over manually."
            />
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    {activeConv.customer?.name || activeConv.customer?.phone}
                  </h2>
                  <span className="text-xs text-slate-400">{activeConv.customer?.phone}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                  <span
                    className={
                      windowOpen ? 'text-emerald-600 font-medium' : 'text-amber-600 font-medium'
                    }
                  >
                    <Clock className="mr-1 inline h-3 w-3" />
                    {windowOpen ? 'Inside 24h Meta window' : 'Outside 24h window (Templates only)'}
                  </span>
                  {activeConv.escalationReason && (
                    <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">
                      Escalated: {activeConv.escalationReason}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleGenerateSuggestion}
                  disabled={loadingSuggestion}
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  {loadingSuggestion ? 'Thinking...' : 'AI Suggest'}
                </Button>
                <Button
                  size="sm"
                  variant={activeConv.aiEnabled ? 'outline' : 'primary'}
                  onClick={handleToggleAi}
                >
                  {activeConv.aiEnabled ? (
                    <>
                      <PauseCircle className="h-3.5 w-3.5 text-amber-600" /> Pause AI (Take Over)
                    </>
                  ) : (
                    <>
                      <PlayCircle className="h-3.5 w-3.5" /> Resume AI
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {(activeConv.messages || []).map((m: any) => {
                const isOutbound = m.direction === 'OUTBOUND'
                return (
                  <div
                    key={m.id}
                    className={`flex ${isOutbound ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2.5 shadow-sm ${
                        isOutbound
                          ? m.senderType === 'AI'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-900'
                      }`}
                    >
                      {isOutbound && (
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-80">
                          {m.senderType === 'AI'
                            ? 'AI Sales Agent'
                            : m.senderUser?.name || 'Human Agent'}
                        </p>
                      )}

                      {m.mediaUrl && m.messageType === 'IMAGE' && (
                        <img
                          src={m.mediaUrl}
                          alt={m.mediaCaption || 'Product photo'}
                          className="mb-2 max-h-60 rounded-lg object-cover"
                        />
                      )}
                      {m.mediaUrl && m.messageType === 'VIDEO' && (
                        <video
                          src={m.mediaUrl}
                          controls
                          className="mb-2 max-h-60 rounded-lg"
                        />
                      )}
                      {m.mediaUrl && m.messageType === 'DOCUMENT' && (
                        <a
                          href={m.mediaUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mb-2 block underline text-xs"
                        >
                          View attached document
                        </a>
                      )}

                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{m.content}</p>

                      <div
                        className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                          isOutbound ? 'text-white/75' : 'text-slate-400'
                        }`}
                      >
                        <span>
                          {new Date(m.sentAt || m.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                        {isOutbound &&
                          (m.deliveryStatus === 'READ' ? (
                            <CheckCheck className="h-3 w-3 text-sky-200" />
                          ) : m.deliveryStatus === 'DELIVERED' ? (
                            <CheckCheck className="h-3 w-3" />
                          ) : (
                            <Check className="h-3 w-3" />
                          ))}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* AI Reply Suggestion Banner */}
            {suggestion && (
              <div className="mx-4 mb-2 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-indigo-800">
                    <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                    AI Suggested Reply (Intent: {suggestion.detectedIntent}, Score:{' '}
                    {suggestion.intentScore})
                  </span>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setReplyText(suggestion.replyText)
                        setSuggestion(null)
                      }}
                    >
                      Edit in Composer
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setReplyText(suggestion.replyText)
                        setSuggestion(null)
                      }}
                    >
                      Use Reply
                    </Button>
                  </div>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-slate-700">{suggestion.replyText}</p>
              </div>
            )}

            {/* Reply Composer */}
            <form
              onSubmit={handleSendManualReply}
              className="border-t border-slate-200 bg-white p-3 space-y-2"
            >
              {showImageInput && (
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Paste CeyRaa product image URL to send..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowImageInput((v) => !v)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  title="Attach product image URL"
                >
                  <ImageIcon className="h-4 w-4" />
                </button>
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type a manual reply in English, Sinhala, or Singlish..."
                  className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <Button type="submit" disabled={sending}>
                  <Send className="h-4 w-4" /> Send
                </Button>
              </div>
            </form>
          </>
        )}
      </div>

      {/* RIGHT PANE: Customer & Lead Inspector */}
      {activeConv && (
        <div className="hidden w-80 shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-white p-4 space-y-5 xl:flex">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Customer Profile
            </p>
            <h3 className="mt-1 text-sm font-bold text-slate-900">
              {activeConv.customer?.name || activeConv.customer?.phone}
            </h3>
            <p className="text-xs text-slate-500">{activeConv.customer?.phone}</p>
            <p className="mt-1 text-xs text-slate-500">
              Language: <strong className="uppercase">{activeConv.customer?.preferredLanguage}</strong>
            </p>
          </div>

          {activeConv.lead && (
            <>
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Lead Status & Intent
                </p>
                <select
                  value={activeConv.lead.status}
                  onChange={(e) => handleLeadStatusChange(e.target.value as LeadStatus)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium"
                >
                  {ALL_LEAD_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {LEAD_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Purchase Intent</span>
                    <span className="font-semibold text-indigo-700">
                      {activeConv.lead.intentScore}/100
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-indigo-600"
                      style={{ width: `${activeConv.lead.intentScore}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Ad Attribution */}
              {(activeConv.lead.adMapping || activeConv.lead.adId) && (
                <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 text-xs space-y-1">
                  <p className="font-semibold text-indigo-800 flex items-center gap-1">
                    <Megaphone className="h-3.5 w-3.5" /> Ad Attribution
                  </p>
                  <p className="text-slate-700">
                    Source: <strong>{activeConv.lead.sourceType}</strong>
                  </p>
                  {activeConv.lead.adMapping && (
                    <p className="text-slate-700">
                      Mapped Product:{' '}
                      <strong>
                        {activeConv.lead.adMapping.primaryDesignName} (
                        {activeConv.lead.adMapping.primaryDesignCode})
                      </strong>
                    </p>
                  )}
                  {activeConv.lead.adId && (
                    <p className="font-mono text-[11px] text-slate-500">
                      Ad ID: {activeConv.lead.adId}
                    </p>
                  )}
                </div>
              )}

              {/* Interested Products & Preferences */}
              <div className="space-y-2 border-t border-slate-100 pt-4 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Preferences & Interested Items
                </p>
                <div className="flex flex-wrap gap-1">
                  {(activeConv.lead.requestedSizes || []).map((s: string) => (
                    <span key={s} className="rounded bg-slate-100 px-2 py-0.5 font-medium">
                      Size: {s}
                    </span>
                  ))}
                  {(activeConv.lead.requestedColors || []).map((c: string) => (
                    <span key={c} className="rounded bg-slate-100 px-2 py-0.5 font-medium">
                      Color: {c}
                    </span>
                  ))}
                </div>
                {Array.isArray(activeConv.lead.interestedProducts) &&
                  activeConv.lead.interestedProducts.map((p: any, i: number) => (
                    <div
                      key={i}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium"
                    >
                      {p.name || p.code} {p.code ? `(${p.code})` : ''}
                    </div>
                  ))}
              </div>

              {/* Orders */}
              <div className="space-y-2 border-t border-slate-100 pt-4 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Orders ({activeConv.lead.orders?.length || 0})
                </p>
                {(activeConv.lead.orders || []).map((o: any) => (
                  <div key={o.id} className="rounded-lg border border-slate-200 p-2.5">
                    <div className="flex justify-between font-semibold">
                      <span>{o.externalOrderId || o.orderNumber}</span>
                      <span>{formatCurrency(o.totalAmount)}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">Status: {o.status}</p>
                  </div>
                ))}
              </div>

              {/* Internal Notes */}
              <div className="space-y-2 border-t border-slate-100 pt-4 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Internal Notes
                </p>
                <div className="flex gap-1.5">
                  <input
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add team note..."
                    className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <Button size="sm" onClick={handleAddNote}>
                    Add
                  </Button>
                </div>
                <div className="space-y-1.5">
                  {(activeConv.lead.notes || []).map((n: any) => (
                    <div key={n.id} className="rounded-lg bg-amber-50/70 p-2 text-[11px]">
                      <p className="text-slate-800">{n.content}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {n.author?.name || 'Team'} · {formatRelativeTime(n.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Simulate Inbound WhatsApp Modal */}
      {showSimModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Simulate Incoming WhatsApp Message / Ad Click
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Runs the real webhook pipeline, Ad-to-Product resolver, CRM lead creation, and AI
              reply engine.
            </p>
            <form onSubmit={handleSimulateInbound} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Customer Phone</label>
                <input
                  value={simPhone}
                  onChange={(e) => setSimPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Customer Name</label>
                <input
                  value={simName}
                  onChange={(e) => setSimName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Meta Ad ID (optional — triggers Ad-to-Product Mapping)
                </label>
                <input
                  value={simAdId}
                  onChange={(e) => setSimAdId(e.target.value)}
                  placeholder="Paste mapped Ad ID..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Customer Message</label>
                <textarea
                  rows={3}
                  value={simMsg}
                  onChange={(e) => setSimMsg(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowSimModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Send Simulated Webhook</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
