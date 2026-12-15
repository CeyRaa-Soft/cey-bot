'use client'

import React, { useEffect, useState } from 'react'
import { Bot, RotateCcw, Send, Sparkles, Wrench } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { AdProductMapping } from '@/lib/types'
import { Button, Card, LeadStatusBadge, PageHeader } from '@/components/ui/primitives'

interface SimMessage {
  role: 'user' | 'assistant'
  content: string
  mediaActions?: Array<{ type: string; url: string; caption?: string }>
}

export default function PlaygroundPage() {
  const [mappings, setMappings] = useState<AdProductMapping[]>([])
  const [selectedMappingId, setSelectedMappingId] = useState('')
  const [messages, setMessages] = useState<SimMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [lastDecision, setLastDecision] = useState<any | null>(null)
  const [orderDraft, setOrderDraft] = useState<any | null>(null)

  useEffect(() => {
    apiFetch<AdProductMapping[]>('/api/ad-mappings')
      .then(setMappings)
      .catch(() => undefined)
  }, [])

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim()
    if (!text) return
    setInput('')
    setLoading(true)

    const nextHistory = [...messages, { role: 'user' as const, content: text }]
    setMessages(nextHistory)

    try {
      const decision = await apiFetch<any>('/api/ai/playground/simulate', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          adMappingId: selectedMappingId || null,
          existingOrderDraft: orderDraft
        })
      })

      setLastDecision(decision)
      if (decision.orderDraftUpdate) {
        setOrderDraft({ ...(orderDraft || {}), ...decision.orderDraftUpdate })
      }
      setMessages([
        ...nextHistory,
        {
          role: 'assistant',
          content: decision.replyText,
          mediaActions: decision.mediaActions
        }
      ])
    } catch (e: any) {
      setMessages([
        ...nextHistory,
        { role: 'assistant', content: `Error running simulation: ${e.message}` }
      ])
    } finally {
      setLoading(false)
    }
  }

  const resetChat = () => {
    setMessages([])
    setLastDecision(null)
    setOrderDraft(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Sales Agent Testing Playground"
        subtitle="Simulate customer conversations (English, Sinhala, Singlish, Tamil) and Ad clicks against your live CeyRaa backend before going live"
        actions={
          <Button variant="outline" size="sm" onClick={resetChat}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset Session
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Chat Simulator */}
        <Card className="flex h-[680px] flex-col lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <span className="text-sm font-bold text-slate-900">WhatsApp Customer Simulator</span>
            </div>
            <select
              value={selectedMappingId}
              onChange={(e) => setSelectedMappingId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            >
              <option value="">Organic Inquiry (No Ad Referral)</option>
              {mappings.map((m) => (
                <option key={m.id} value={m.id}>
                  Simulate Ad Click: {m.name} ({m.primaryDesignCode})
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
            {messages.length === 0 && (
              <div className="py-10 text-center space-y-3">
                <Bot className="mx-auto h-8 w-8 text-indigo-500" />
                <p className="text-sm font-medium text-slate-700">
                  Try a quick test prompt below or type your own message
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {[
                    'Hi, meke price kiyada? M size thiyenawada?',
                    'Can you send real photos and the size chart?',
                    'How much is delivery and do you have Cash on Delivery?',
                    'I want to order 1 piece in Black size M'
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => sendMessage(prompt)}
                      className="rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-xs text-indigo-700 hover:bg-indigo-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                    m.role === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-900'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.mediaActions && m.mediaActions.length > 0 && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {m.mediaActions.map((media, mi) => (
                        <div key={mi} className="overflow-hidden rounded-lg border border-slate-200">
                          <img
                            src={media.url}
                            alt={media.caption || media.type}
                            className="h-32 w-full object-cover"
                          />
                          <p className="bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600">
                            [{media.type}] {media.caption}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && <p className="text-xs text-slate-400">AI is querying CeyRaa catalog...</p>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="flex gap-2 border-t border-slate-200 p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type as a customer (English / Sinhala / Singlish / Tamil)..."
              className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
            <Button type="submit" disabled={loading}>
              <Send className="h-4 w-4" /> Send
            </Button>
          </form>
        </Card>

        {/* Decision & Tool Call Inspector */}
        <Card className="h-[680px] overflow-y-auto p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">AI Decision Inspector</h2>
          {!lastDecision ? (
            <p className="text-xs text-slate-500">
              Send a simulated message to inspect CeyRaa backend tool calls, ad resolution, intent
              scoring, media verification, and order draft state.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <p className="text-slate-400">Provider / Model</p>
                  <p className="font-mono font-semibold text-slate-800">
                    {lastDecision.providerUsed} · {lastDecision.modelUsed}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <p className="text-slate-400">Latency</p>
                  <p className="font-semibold text-slate-800">{lastDecision.latencyMs}ms</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <p className="text-slate-400">Detected Intent</p>
                  <p className="font-semibold text-indigo-700">{lastDecision.detectedIntent}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <p className="text-slate-400">Intent Score</p>
                  <p className="font-bold text-slate-900">{lastDecision.intentScore}/100</p>
                </div>
              </div>

              <div>
                <p className="mb-1 text-[11px] font-semibold text-slate-500">
                  Suggested Lead Status
                </p>
                <LeadStatusBadge status={lastDecision.suggestedLeadStatus} />
              </div>

              {lastDecision.resolvedAdMapping && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3">
                  <p className="font-semibold text-indigo-800">Matched Ad Mapping</p>
                  <p className="mt-0.5 text-slate-700">
                    {lastDecision.resolvedAdMapping.name} →{' '}
                    <strong>{lastDecision.resolvedAdMapping.primaryDesignCode}</strong>
                  </p>
                </div>
              )}

              <div>
                <p className="mb-1.5 flex items-center gap-1 font-semibold text-slate-700">
                  <Wrench className="h-3.5 w-3.5 text-indigo-600" /> Live CeyRaa Tool Calls (
                  {lastDecision.toolCalls?.length || 0})
                </p>
                <div className="space-y-1.5">
                  {(lastDecision.toolCalls || []).map((t: any, i: number) => (
                    <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <p className="font-mono font-semibold text-indigo-700">{t.tool}</p>
                      <p className="text-slate-600">{t.summary}</p>
                    </div>
                  ))}
                </div>
              </div>

              {lastDecision.followupTrigger && (
                <div className="rounded-lg bg-amber-50 p-2.5 text-amber-800">
                  Follow-up Scheduled: <strong>{lastDecision.followupTrigger}</strong>
                </div>
              )}

              {orderDraft && (
                <div>
                  <p className="mb-1 font-semibold text-slate-700">Collected Order Draft</p>
                  <pre className="overflow-x-auto rounded-lg bg-slate-900 p-2.5 text-[11px] text-emerald-300">
                    {JSON.stringify(orderDraft, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
