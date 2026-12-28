'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Check,
  CheckCheck,
  Clock,
  Image as ImageIcon,
  Info,
  Megaphone,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  User,
  X
} from 'lucide-react'
import { apiFetch, buildAdminHubSsoUrl } from '@/lib/api'
import { formatCurrency, formatRelativeTime } from '@/lib/types'
import { Button, EmptyState, LeadStatusBadge } from '@/components/ui/primitives'

export default function InboxPage() {
  const [conversations, setConversations] = useState<any[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mobilePane, setMobilePane] = useState<'list' | 'chat'>('list')
  const [showInfoDrawer, setShowInfoDrawer] = useState(false)
  const [activeConv, setActiveConv] = useState<any | null>(null)
  const [search, setSearch] = useState('')
  const [filterMode, setFilterMode] = useState<'ALL' | 'ORDERS' | 'NEEDS_HUMAN' | 'UNREAD'>('ALL')
  const [confirmingOrderId, setConfirmingOrderId] = useState<string | null>(null)
  const [orderNotice, setOrderNotice] = useState('')

  const [replyText, setReplyText] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [showImageInput, setShowImageInput] = useState(false)
  const [sending, setSending] = useState(false)

  const [suggestion, setSuggestion] = useState<any | null>(null)
  const [loadingSuggestion, setLoadingSuggestion] = useState(false)
  const [noteInput, setNoteInput] = useState('')
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const prevMsgCountRef = useRef<number>(0)

  const loadConversations = async () => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (filterMode === 'UNREAD') params.set('unreadOnly', 'true')
    const list = await apiFetch<any[]>(`/api/bot/conversations?${params.toString()}`)
    const filtered =
      filterMode === 'ORDERS'
        ? list.filter((c) => c.hasOrderAction)
        : filterMode === 'NEEDS_HUMAN'
          ? list.filter((c) => c.needsHumanAttention || (!c.hasOrderAction && c.handlerMode === 'HUMAN'))
          : list
    // Prioritize RED (Order Action) -> AMBER (Needs Human) -> Latest message
    const sorted = [...filtered].sort((a, b) => {
      const score = (x: any) => (x.hasOrderAction ? 2 : x.needsHumanAttention ? 1 : 0)
      const diff = score(b) - score(a)
      if (diff !== 0) return diff
      return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    })
    setConversations(sorted)
    setSelectedId((curr) => curr || (sorted.length > 0 ? sorted[0].id : null))
  }

  const handleConfirmPendingOrder = async (orderId: string) => {
    setConfirmingOrderId(orderId)
    setOrderNotice('')
    try {
      const res = await apiFetch<any>(`/api/bot/orders/${orderId}/sync`, { method: 'POST' })
      if (res.success) {
        setOrderNotice(`Order confirmed in CeyRaa! Ref: ${res.order.externalOrderId}`)
      } else {
        setOrderNotice(`Could not confirm yet: ${res.error}`)
      }
      if (activeConv) await loadConversationDetail(activeConv.id)
      await loadConversations()
    } catch (e: any) {
      setOrderNotice(e.message)
    } finally {
      setConfirmingOrderId(null)
    }
  }

  const loadConversationDetail = async (id: string) => {
    const detail = await apiFetch<any>(`/api/bot/conversations/${id}`)
    setActiveConv(detail)
    const count = detail?.messages?.length || 0
    if (count > prevMsgCountRef.current) {
      prevMsgCountRef.current = count
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80)
    }
  }

  // Live auto-polling for conversation list (every 4s)
  useEffect(() => {
    loadConversations().catch(() => undefined)
    const timer = setInterval(() => {
      if (!document.hidden) loadConversations().catch(() => undefined)
    }, 4000)
    return () => clearInterval(timer)
  }, [search, filterMode])

  // Live auto-polling for active chat thread (every 3s)
  useEffect(() => {
    if (!selectedId) return
    prevMsgCountRef.current = 0
    setSuggestion(null)
    loadConversationDetail(selectedId).catch(() => undefined)
    const timer = setInterval(() => {
      if (!document.hidden) loadConversationDetail(selectedId).catch(() => undefined)
    }, 3000)
    return () => clearInterval(timer)
  }, [selectedId])

  const handleSendManualReply = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!activeConv || (!replyText.trim() && !imageUrl.trim())) return
    setSending(true)
    try {
      await apiFetch(`/api/bot/conversations/${activeConv.id}/messages`, {
        method: 'POST',
        body: JSON.stringify(
          imageUrl.trim()
            ? {
                messageType: 'IMAGE',
                mediaUrl: imageUrl.trim(),
                mediaCaption: replyText.trim() || undefined,
                pauseAiOnManualReply: true
              }
            : { messageType: 'TEXT', content: replyText.trim(), pauseAiOnManualReply: true }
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

  const handleToggleIgnoreContact = async () => {
    if (!activeConv) return
    const nextVal = !Boolean(activeConv.customer?.isSupplierOrInternal)
    await apiFetch(`/api/bot/conversations/${activeConv.id}/ignore-contact`, {
      method: 'PATCH',
      body: JSON.stringify({ isSupplierOrInternal: nextVal })
    })
    await loadConversationDetail(activeConv.id)
    await loadConversations()
  }

  const handleToggleAi = async () => {
    if (!activeConv) return
    await apiFetch(`/api/bot/conversations/${activeConv.id}/ai-toggle`, {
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
      const res = await apiFetch(`/api/bot/ai/conversations/${activeConv.id}/suggest`, {
        method: 'POST'
      })
      setSuggestion(res)
    } finally {
      setLoadingSuggestion(false)
    }
  }

  const handleAddNote = async () => {
    if (!activeConv?.lead?.id || !noteInput.trim()) return
    await apiFetch(`/api/bot/leads/${activeConv.lead.id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ content: noteInput.trim() })
    })
    setNoteInput('')
    await loadConversationDetail(activeConv.id)
  }

  const selectConversation = (id: string) => {
    setSelectedId(id)
    setMobilePane('chat')
    setShowInfoDrawer(false)
  }

  const windowOpen =
    activeConv?.windowExpiresAt && new Date(activeConv.windowExpiresAt).getTime() > Date.now()

  const renderCustomerIntelligence = () => (
    <>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Customer Profile
        </p>
        <h3 className="mt-1 text-sm font-bold text-slate-900">
          {activeConv.customer?.name || activeConv.customer?.phone}
        </h3>
        <p className="text-xs text-slate-500">{activeConv.customer?.phone}</p>
        <p className="mt-1 text-xs text-slate-500">
          Language:{' '}
          <strong className="uppercase">{activeConv.customer?.preferredLanguage}</strong>
        </p>
        <button
          type="button"
          onClick={handleToggleIgnoreContact}
          className={`mt-2.5 w-full rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
            activeConv.customer?.isSupplierOrInternal
              ? 'border-slate-400 bg-slate-800 text-white hover:bg-slate-700'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          {activeConv.customer?.isSupplierOrInternal
            ? 'Supplier / Team (AI Ignored) ✓'
            : 'Mark as Supplier / Team (Ignore AI)'}
        </button>
      </div>

      {activeConv.lead && (
        <>
          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Auto Lead Status & Intent
              </p>
              <span className="text-[10px] font-medium text-indigo-600">AI Managed</span>
            </div>
            <div>
              <LeadStatusBadge status={activeConv.lead.status} />
            </div>
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Buying Intent</span>
                <span className="font-semibold text-indigo-700">
                  {activeConv.lead.intentScore}%
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-100">
                <div
                  className="h-2 rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${activeConv.lead.intentScore}%` }}
                />
              </div>
              {activeConv.lead.intentSummary && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Signal: <span className="font-medium">{activeConv.lead.intentSummary}</span>
                </p>
              )}
            </div>
          </div>

          {(activeConv.lead.adMapping || activeConv.lead.adId) && (
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 text-xs space-y-1">
              <p className="font-semibold text-indigo-800 flex items-center gap-1">
                <Megaphone className="h-3.5 w-3.5" /> Ad / Post Attribution
              </p>
              <p className="text-slate-700">
                Source: <strong>{activeConv.lead.sourceType}</strong>
              </p>
              {activeConv.lead.adMapping && (
                <p className="text-slate-700">
                  Product:{' '}
                  <strong>
                    {activeConv.lead.adMapping.primaryDesignName} (
                    {activeConv.lead.adMapping.primaryDesignCode})
                  </strong>
                </p>
              )}
            </div>
          )}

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

          <div className="space-y-2 border-t border-slate-100 pt-4 text-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Orders ({activeConv.lead.orders?.length || 0})
            </p>
            {orderNotice && (
              <div className="rounded-lg bg-indigo-50 p-2 text-[11px] font-medium text-indigo-800">
                {orderNotice}
              </div>
            )}
            {(activeConv.lead.orders || []).map((o: any) => (
              <div
                key={o.id}
                className={`rounded-lg border p-2.5 space-y-1.5 ${
                  o.status === 'PENDING_CONFIRMATION'
                    ? 'border-rose-300 bg-rose-50/70'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex justify-between font-semibold">
                  <span>{o.externalOrderId || o.orderNumber}</span>
                  <span>{formatCurrency(o.totalAmount)}</span>
                </div>
                <p className="text-[11px] text-slate-700">
                  {o.customerName} · {o.phone1}
                </p>
                <p className="text-[11px] text-slate-500">{o.deliveryAddress}</p>
                <p className="text-[11px] font-semibold text-slate-600">
                  Status: {o.status} · Delivery:{' '}
                  {Number(o.deliveryCost) === 0 ? 'FREE' : formatCurrency(o.deliveryCost)}
                </p>
                {!o.syncedToBackend && o.status !== 'CANCELLED' ? (
                  <Button
                    size="sm"
                    variant="danger"
                    className="w-full mt-1"
                    disabled={confirmingOrderId === o.id}
                    onClick={() => handleConfirmPendingOrder(o.id)}
                  >
                    {confirmingOrderId === o.id ? 'Confirming...' : 'Confirm & Send to CeyRaa'}
                  </Button>
                ) : o.syncedToBackend ? (
                  <a
                    href={buildAdminHubSsoUrl('/customer-orders')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block w-full rounded-lg border border-emerald-200 bg-emerald-50 py-1.5 text-center text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    View in Admin Hub ↗
                  </a>
                ) : null}
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4 text-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Team Notes
            </p>
            <div className="flex gap-1.5">
              <input
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add internal note..."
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
    </>
  )

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-white">
      {/* LEFT PANE: Conversations List */}
      <div
        className={`${
          mobilePane === 'list' ? 'flex w-full' : 'hidden'
        } md:flex md:w-80 shrink-0 flex-col border-r border-slate-200 bg-white`}
      >
        <div className="border-b border-slate-200 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">WhatsApp Inbox</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live
            </span>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-sm md:py-1.5 md:text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px]">
            {(
              [
                ['ALL', 'All'],
                ['ORDERS', 'Orders'],
                ['NEEDS_HUMAN', 'Human'],
                ['UNREAD', 'Unread']
              ] as const
            ).map(([tab, label]) => (
              <button
                key={tab}
                onClick={() => setFilterMode(tab)}
                className={`rounded-md py-1.5 md:py-1 font-medium ${
                  filterMode === tab
                    ? tab === 'ORDERS'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : tab === 'NEEDS_HUMAN'
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 pb-6">
          {conversations.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-5 w-5" />}
              title="No conversations yet"
              description="New WhatsApp messages sent to your CeyRaa number appear here live automatically."
            />
          ) : (
            conversations.map((c) => {
              const selected = c.id === selectedId
              const isOrderAction = Boolean(c.hasOrderAction)
              const isHumanAction = !isOrderAction && Boolean(c.needsHumanAttention)
              return (
                <button
                  key={c.id}
                  onClick={() => selectConversation(c.id)}
                  className={`flex w-full items-start gap-3 p-3.5 text-left transition-colors ${
                    isOrderAction
                      ? selected
                        ? 'border-l-4 border-l-rose-600 bg-rose-100/80'
                        : 'border-l-4 border-l-rose-500 bg-rose-50/80 hover:bg-rose-100/60'
                      : isHumanAction
                        ? selected
                          ? 'border-l-4 border-l-amber-600 bg-amber-100/80'
                          : 'border-l-4 border-l-amber-500 bg-amber-50/80 hover:bg-amber-100/60'
                        : selected
                          ? 'bg-indigo-50/70'
                          : 'hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isOrderAction
                        ? 'bg-rose-600 text-white'
                        : isHumanAction
                          ? 'bg-amber-500 text-white'
                          : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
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
                    <p className="mt-0.5 truncate text-xs text-slate-600">
                      {c.lastMessagePreview || 'No messages'}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-1">
                      {isOrderAction ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          <ShoppingBag className="h-2.5 w-2.5" /> Order Action
                        </span>
                      ) : isHumanAction ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                          <AlertCircle className="h-2.5 w-2.5" /> Human Needed
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            c.aiEnabled
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {c.aiEnabled ? (
                            <Bot className="h-2.5 w-2.5" />
                          ) : (
                            <User className="h-2.5 w-2.5" />
                          )}
                          {c.aiEnabled ? 'AI Active' : 'Human'}
                        </span>
                      )}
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
      <div
        className={`${
          mobilePane === 'chat' ? 'flex w-full' : 'hidden'
        } md:flex min-w-0 flex-1 flex-col bg-slate-50 overflow-hidden`}
      >
        {!activeConv ? (
          <div className="flex flex-1 items-center justify-center p-4">
            <EmptyState
              icon={<MessageSquare className="h-6 w-6" />}
              title="Select a WhatsApp conversation"
              description="Choose a customer thread from the list to read messages or reply directly."
            />
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="shrink-0 border-b border-slate-200 bg-white px-2.5 py-2.5 sm:px-5 sm:py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMobilePane('list')}
                    aria-label="Back to inbox"
                    className="shrink-0 rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="truncate text-sm font-bold text-slate-900">
                        {activeConv.customer?.name || activeConv.customer?.phone}
                      </h2>
                      <span className="hidden sm:inline truncate text-xs text-slate-400">
                        {activeConv.customer?.phone}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={
                          windowOpen ? 'text-emerald-600 font-medium' : 'text-amber-600 font-medium'
                        }
                      >
                        <Clock className="mr-0.5 inline h-3 w-3" />
                        {windowOpen ? '24h open' : 'Outside 24h'}
                      </span>
                      <span className="text-slate-400 sm:hidden">
                        · {activeConv.customer?.phone}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleGenerateSuggestion}
                    disabled={loadingSuggestion}
                    title="Generate AI Draft"
                    className="px-2 sm:px-2.5"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                    <span className="hidden sm:inline">
                      {loadingSuggestion ? 'Thinking...' : 'AI Draft'}
                    </span>
                  </Button>
                  <Button
                    size="sm"
                    variant={activeConv.aiEnabled ? 'outline' : 'primary'}
                    onClick={handleToggleAi}
                    title={activeConv.aiEnabled ? 'Lock AI Off' : 'Resume AI'}
                    className="px-2 sm:px-2.5"
                  >
                    {activeConv.aiEnabled ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                        <span className="hidden sm:inline">Lock AI Off</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Resume AI</span>
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant={activeConv.hasOrderAction ? 'danger' : 'outline'}
                    onClick={() => setShowInfoDrawer(true)}
                    title="Customer & Order Details"
                    className="xl:hidden px-2 sm:px-2.5"
                  >
                    <Info className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {activeConv.hasOrderAction ? 'Order' : 'Info'}
                    </span>
                  </Button>
                </div>
              </div>

              {/* Status alerts strip */}
              {(activeConv.hasOrderAction ||
                activeConv.needsHumanAttention ||
                !activeConv.aiEnabled) && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                  {activeConv.hasOrderAction && (
                    <button
                      type="button"
                      onClick={() => setShowInfoDrawer(true)}
                      className="inline-flex items-center gap-1 rounded bg-rose-600 px-2 py-0.5 font-bold text-white"
                    >
                      🔴 Converted Order Pending · Tap to Confirm
                    </button>
                  )}
                  {activeConv.needsHumanAttention && (
                    <span className="rounded bg-amber-500 px-2 py-0.5 font-bold text-white">
                      🟠 Needs Human · {activeConv.escalationReason || 'AI stayed silent'}
                    </span>
                  )}
                  {!activeConv.aiEnabled && !activeConv.needsHumanAttention && (
                    <span className="rounded bg-sky-50 px-2 py-0.5 font-medium text-sky-700">
                      Human handling · AI stepped back
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto px-3 py-3 sm:p-5">
              {(activeConv.messages || []).map((m: any) => {
                const isOutbound = m.direction === 'OUTBOUND'
                return (
                  <div
                    key={m.id}
                    className={`flex ${isOutbound ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[86%] sm:max-w-[75%] rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 shadow-sm break-words ${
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

                      {(m.replyToPreview || m.replyToMediaUrl) && (
                        <div
                          className={`mb-2 flex items-center gap-2 rounded-lg border-l-4 px-2.5 py-1.5 text-xs ${
                            isOutbound
                              ? 'border-white/70 bg-white/15 text-white/95'
                              : 'border-indigo-500 bg-slate-100 text-slate-700'
                          }`}
                        >
                          {m.replyToMediaUrl && (
                            <img
                              src={m.replyToMediaUrl}
                              alt="Quoted item"
                              className="h-9 w-9 shrink-0 rounded object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold opacity-75">
                              Replying to {m.replyToDesignCode ? `(${m.replyToDesignCode})` : 'message'}
                            </p>
                            <p className="truncate text-xs">
                              {m.replyToPreview || 'Photo message'}
                            </p>
                          </div>
                        </div>
                      )}

                      {m.mediaUrl && m.messageType === 'IMAGE' && (
                        <a href={m.mediaUrl} target="_blank" rel="noreferrer" className="block mb-2">
                          <img
                            src={m.mediaUrl}
                            alt={m.mediaCaption || 'Shared image'}
                            className="max-h-64 w-full max-w-[240px] rounded-lg object-cover"
                            onError={(e) => {
                              ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                            }}
                          />
                        </a>
                      )}
                      {m.mediaUrl && m.messageType === 'VIDEO' && (
                        <video src={m.mediaUrl} controls className="mb-2 max-h-60 w-full rounded-lg" />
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

                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                        {m.content}
                      </p>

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
              <div ref={bottomRef} />
            </div>

            {/* AI Reply Suggestion Banner */}
            {suggestion && (
              <div className="mx-3 mb-2 sm:mx-4 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-indigo-800">
                    <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                    {suggestion.shouldStaySilent
                      ? `AI recommends manual reply (${suggestion.silenceReason})`
                      : `AI Draft (${suggestion.detectedIntent})`}
                  </span>
                  {!suggestion.shouldStaySilent && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setReplyText(suggestion.replyText)
                        setSuggestion(null)
                      }}
                    >
                      Insert Draft
                    </Button>
                  )}
                </div>
                {suggestion.replyText && (
                  <p className="mt-1.5 whitespace-pre-wrap text-slate-700">
                    {suggestion.replyText}
                  </p>
                )}
              </div>
            )}

            {/* Reply Composer (automatically steps AI back when human sends) */}
            <form
              onSubmit={handleSendManualReply}
              className="shrink-0 border-t border-slate-200 bg-white px-2.5 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:p-3 space-y-2"
            >
              {showImageInput && (
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Paste CeyRaa product image URL to send..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm sm:text-xs"
                />
              )}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setShowImageInput((v) => !v)}
                  className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  title="Attach product image URL"
                >
                  <ImageIcon className="h-4 w-4" />
                </button>
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Reply as human..."
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-base sm:text-sm focus:border-indigo-500 focus:outline-none"
                />
                <Button type="submit" disabled={sending} className="shrink-0 px-3">
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Send</span>
                </Button>
              </div>
            </form>
          </>
        )}
      </div>

      {/* RIGHT PANE (Desktop xl+): Auto-Managed Customer & Lead Intelligence */}
      {activeConv && (
        <div className="hidden w-80 shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-white p-4 space-y-5 xl:flex">
          {renderCustomerIntelligence()}
        </div>
      )}

      {/* MOBILE / TABLET SLIDE-OVER DRAWER (< xl): Customer & Order Intelligence */}
      {activeConv && showInfoDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end xl:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setShowInfoDrawer(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-sm flex-col bg-white shadow-xl">
            <div className="safe-top flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4">
              <h3 className="text-sm font-bold text-slate-900">Customer & Orders</h3>
              <button
                type="button"
                onClick={() => setShowInfoDrawer(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-5 safe-bottom">
              {renderCustomerIntelligence()}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
