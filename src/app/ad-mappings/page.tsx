'use client'

import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Link2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users
} from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { AdProductMapping, formatCurrency, NormalizedProduct } from '@/lib/types'
import { Button, Card, EmptyState, PageHeader } from '@/components/ui/primitives'

interface InspectedInput {
  inputType: 'AD_ID' | 'POST_URL' | 'POST_DESCRIPTION'
  platform: 'FACEBOOK' | 'INSTAGRAM' | 'META' | 'OTHER'
  adId: string | null
  referralSourceUrl: string | null
  suggestedName: string
  fetchedTitle: string | null
  fetchedDescription: string | null
  extractedKeywords: string[]
  extractedPromoNotes: string | null
  existingConflict: { id: string; name: string; primaryDesignCode: string } | null
  suggestedProducts: NormalizedProduct[]
}

export default function AdMappingsPage() {
  const [mappings, setMappings] = useState<AdProductMapping[]>([])
  const [catalog, setCatalog] = useState<NormalizedProduct[]>([])
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'live' | 'offline'>('loading')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [productSearch, setProductSearch] = useState('')
  const [error, setError] = useState('')

  // Step 1: Fetch & Identify pasted Ad ID / Post URL / Post Description
  const [rawInput, setRawInput] = useState('')
  const [fetching, setFetching] = useState(false)
  const [inspected, setInspected] = useState<InspectedInput | null>(null)

  // Step 2: Unlocked only after Fetch (or when editing an existing mapping)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [platform, setPlatform] = useState<'FACEBOOK' | 'INSTAGRAM' | 'META' | 'OTHER'>('META')
  const [adId, setAdId] = useState('')
  const [campaignName, setCampaignName] = useState('')
  const [referralSourceUrl, setReferralSourceUrl] = useState('')
  const [headlineKeywords, setHeadlineKeywords] = useState('')
  const [primaryDesignId, setPrimaryDesignId] = useState('')
  const [primaryDesignCode, setPrimaryDesignCode] = useState('')
  const [primaryDesignName, setPrimaryDesignName] = useState('')
  const [freeDelivery, setFreeDelivery] = useState(false)
  const [discountText, setDiscountText] = useState('')
  const [multiBuyOfferText, setMultiBuyOfferText] = useState('')
  const [customGreeting, setCustomGreeting] = useState('')
  const [promoNotes, setPromoNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const data = await apiFetch<AdProductMapping[]>('/api/bot/ad-mappings')
      setMappings(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const loadCatalog = async () => {
    setCatalogStatus('loading')
    try {
      const products = await apiFetch<NormalizedProduct[]>('/api/bot/products/designs')
      setCatalog(products)
      setCatalogStatus('live')
    } catch {
      setCatalogStatus('offline')
    }
  }

  useEffect(() => {
    loadData()
    loadCatalog()
  }, [])

  const resetForm = () => {
    setEditingId(null)
    setRawInput('')
    setInspected(null)
    setName('')
    setPlatform('META')
    setAdId('')
    setCampaignName('')
    setReferralSourceUrl('')
    setHeadlineKeywords('')
    setPrimaryDesignId('')
    setPrimaryDesignCode('')
    setPrimaryDesignName('')
    setFreeDelivery(false)
    setDiscountText('')
    setMultiBuyOfferText('')
    setCustomGreeting('')
    setPromoNotes('')
    setProductSearch('')
    setError('')
  }

  const handleFetchAndIdentify = async () => {
    if (!rawInput.trim()) return
    setFetching(true)
    setError('')
    try {
      const res = await apiFetch<InspectedInput>('/api/bot/ad-mappings/inspect-input', {
        method: 'POST',
        body: JSON.stringify({ input: rawInput.trim() })
      })
      setInspected(res)
      setName(res.suggestedName || '')
      setPlatform(res.platform || 'META')
      setAdId(res.adId || '')
      setReferralSourceUrl(res.referralSourceUrl || '')
      setHeadlineKeywords((res.extractedKeywords || []).join(', '))
      setPromoNotes(res.extractedPromoNotes || '')

      // Auto-select top suggested CeyRaa dress if there's a strong code/name match
      if (res.suggestedProducts?.length === 1) {
        const p = res.suggestedProducts[0]
        setPrimaryDesignId(p.id)
        setPrimaryDesignCode(p.code)
        setPrimaryDesignName(p.name)
      }
    } catch (e: any) {
      setError(e.message)
    } finally {
      setFetching(false)
    }
  }

  const selectCeyRaaProduct = (p: NormalizedProduct) => {
    setPrimaryDesignId(p.id)
    setPrimaryDesignCode(p.code)
    setPrimaryDesignName(p.name)
    if (!name || name.startsWith('Meta Ad') || name.endsWith('Mapping')) {
      setName(`${p.name} (${p.code})`)
    }
  }

  const handleEdit = (m: AdProductMapping) => {
    setEditingId(m.id)
    setInspected({
      inputType: m.adId ? 'AD_ID' : m.referralSourceUrl ? 'POST_URL' : 'POST_DESCRIPTION',
      platform: m.platform,
      adId: m.adId || null,
      referralSourceUrl: m.referralSourceUrl || null,
      suggestedName: m.name,
      fetchedTitle: m.name,
      fetchedDescription: null,
      extractedKeywords: m.headlineKeywords || [],
      extractedPromoNotes: m.promoNotes || null,
      existingConflict: null,
      suggestedProducts: []
    })
    setName(m.name)
    setPlatform(m.platform)
    setAdId(m.adId || '')
    setCampaignName(m.campaignName || '')
    setReferralSourceUrl(m.referralSourceUrl || '')
    setHeadlineKeywords((m.headlineKeywords || []).join(', '))
    setPrimaryDesignId(m.primaryDesignId)
    setPrimaryDesignCode(m.primaryDesignCode)
    setPrimaryDesignName(m.primaryDesignName)
    setFreeDelivery(Boolean(m.freeDelivery))
    setDiscountText(m.discountText || '')
    setMultiBuyOfferText(m.multiBuyOfferText || '')
    setCustomGreeting(m.customGreeting || '')
    setPromoNotes(m.promoNotes || '')
    setShowForm(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!primaryDesignId) {
      setError('Please select a CeyRaa product from the catalog before saving.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        name: name.trim(),
        platform,
        adId: adId.trim() || null,
        campaignName: campaignName.trim() || null,
        referralSourceUrl: referralSourceUrl.trim() || null,
        headlineKeywords: headlineKeywords
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        primaryDesignId: primaryDesignId.trim(),
        primaryDesignCode: primaryDesignCode.trim(),
        primaryDesignName: primaryDesignName.trim(),
        freeDelivery,
        discountText: discountText.trim() || null,
        multiBuyOfferText: multiBuyOfferText.trim() || null,
        customGreeting: customGreeting.trim() || null,
        promoNotes: promoNotes.trim() || null,
        isActive: true
      }

      if (editingId) {
        await apiFetch(`/api/bot/ad-mappings/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        })
      } else {
        await apiFetch('/api/bot/ad-mappings', {
          method: 'POST',
          body: JSON.stringify(payload)
        })
      }

      resetForm()
      setShowForm(false)
      await loadData()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this Ad-to-Product mapping?')) return
    await apiFetch(`/api/bot/ad-mappings/${id}`, { method: 'DELETE' })
    await loadData()
  }

  const suggestedIds = new Set((inspected?.suggestedProducts || []).map((p) => p.id))
  const filteredCatalog = catalog
    .filter((p) => {
      if (!productSearch.trim()) return true
      const q = productSearch.toLowerCase()
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      )
    })
    .sort((a, b) => Number(suggestedIds.has(b.id)) - Number(suggestedIds.has(a.id)))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ad & Post-to-Product Mapping"
        subtitle="Paste a Meta Ad ID, Facebook/Instagram Post link, or post caption — Cey-Bot fetches & identifies it, then links it to your live CeyRaa dress (works for active and ended ads)"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={loadCatalog}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Catalog
            </Button>
            <Button
              size="sm"
              onClick={() => {
                resetForm()
                setShowForm((v) => !v)
              }}
            >
              <Plus className="h-4 w-4" /> Map New Ad / Post
            </Button>
          </>
        }
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* 2-STEP FETCH-FIRST MAPPING FORM */}
      {showForm && (
        <Card className="p-4 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              {editingId ? 'Edit Ad / Post Mapping' : 'Map a Meta Ad or Post to a CeyRaa Product'}
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowForm(false)
                resetForm()
              }}
            >
              Close
            </Button>
          </div>

          {/* STEP 1: PASTE & FETCH (Required before filling details) */}
          {!editingId && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                Step 1 · Paste Ad ID, FB/IG Post Link, or Post Description & Click Fetch
              </p>
              <textarea
                rows={3}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder="Paste any of these:&#10;• Meta Ad ID (e.g. 1202145678901234)&#10;• Facebook / Instagram Post URL (from Business Suite → Share → Copy link)&#10;• Post caption / description text"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-slate-500">
                  Cey-Bot automatically identifies the ID/URL/keywords and suggests matching CeyRaa
                  dresses.
                </span>
                <Button
                  type="button"
                  onClick={handleFetchAndIdentify}
                  disabled={fetching || rawInput.trim().length < 3}
                  className="w-full sm:w-auto shrink-0"
                >
                  <Sparkles className="h-4 w-4" />
                  {fetching ? 'Fetching & Identifying...' : 'Fetch & Identify'}
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: UNLOCKED ONLY AFTER FETCH */}
          {inspected && (
            <form onSubmit={handleSave} className="space-y-5">
              {/* Identified Summary Banner */}
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs space-y-1">
                <p className="font-bold text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Identified as:{' '}
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-emerald-700">
                    {inspected.inputType}
                  </span>
                  {inspected.platform && (
                    <span className="rounded bg-white px-2 py-0.5 text-indigo-700">
                      {inspected.platform}
                    </span>
                  )}
                </p>
                {inspected.fetchedTitle && (
                  <p className="text-slate-700">
                    Detected Title: <strong>{inspected.fetchedTitle}</strong>
                  </p>
                )}
                {inspected.existingConflict && (
                  <p className="mt-1 flex items-center gap-1 font-semibold text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Warning: Already mapped in &ldquo;{inspected.existingConflict.name}&rdquo; (
                    {inspected.existingConflict.primaryDesignCode}).
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Left: Select CeyRaa Dress */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                      Step 2 · Select CeyRaa Dress *
                    </p>
                    <span className="text-[11px] text-slate-500">
                      {catalogStatus === 'live' ? `${catalog.length} live designs` : 'Loading...'}
                    </span>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search CeyRaa designs by name, code, category..."
                      className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
                    />
                  </div>

                  <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2">
                    {filteredCatalog.map((p) => {
                      const selected = primaryDesignId === p.id
                      const isSuggested = suggestedIds.has(p.id)
                      return (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => selectCeyRaaProduct(p)}
                          className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left transition-colors ${
                            selected
                              ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-500'
                              : isSuggested
                                ? 'border-emerald-300 bg-emerald-50/40 hover:border-indigo-400'
                                : 'border-transparent bg-white hover:border-slate-300'
                          }`}
                        >
                          {p.images[0]?.url ? (
                            <img
                              src={p.images[0].url}
                              alt={p.name}
                              className="h-12 w-12 rounded-md object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-slate-200 text-xs font-bold text-slate-500">
                              {p.code}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {p.name}{' '}
                                <span className="font-mono text-xs text-indigo-600">
                                  ({p.code})
                                </span>
                              </p>
                              {isSuggested && (
                                <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                  Matched
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500">
                              {p.categoryName} · {formatCurrency(p.minPrice)} · {p.totalStock} in
                              stock
                            </p>
                          </div>
                          {selected && <CheckCircle2 className="h-5 w-5 text-indigo-600" />}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Right: Auto-filled Details (Editable) */}
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                    Step 3 · Confirm Mapping Details
                  </p>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Mapping Name *
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Meta Ad ID (if any)
                      </label>
                      <input
                        value={adId}
                        onChange={(e) => setAdId(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Campaign Name (optional)
                      </label>
                      <input
                        value={campaignName}
                        onChange={(e) => setCampaignName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      FB / IG Post URL (matches active & ended ad posts)
                    </label>
                    <input
                      value={referralSourceUrl}
                      onChange={(e) => setReferralSourceUrl(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Matching Keywords / Post Text (comma-separated)
                    </label>
                    <input
                      value={headlineKeywords}
                      onChange={(e) => setHeadlineKeywords(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                      Delivery & Promo Offers for This Dress
                    </p>
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={freeDelivery}
                        onChange={(e) => setFreeDelivery(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      Free Delivery (LKR 0 — otherwise standard LKR 450 COD applies)
                    </label>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600">
                          Discount Offer (optional)
                        </label>
                        <input
                          value={discountText}
                          onChange={(e) => setDiscountText(e.target.value)}
                          placeholder="e.g. 10% OFF / LKR 500 OFF"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600">
                          Multi-Buy Offer (optional)
                        </label>
                        <input
                          value={multiBuyOfferText}
                          onChange={(e) => setMultiBuyOfferText(e.target.value)}
                          placeholder="e.g. Buy 2+ for Free Delivery"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Extra Promo Notes (optional)
                    </label>
                    <input
                      value={promoNotes}
                      onChange={(e) => setPromoNotes(e.target.value)}
                      placeholder="Any other special terms for this ad..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  {primaryDesignId && (
                    <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
                      Selected CeyRaa Dress:{' '}
                      <strong>
                        {primaryDesignName} ({primaryDesignCode})
                      </strong>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowForm(false)
                        resetForm()
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={saving || !primaryDesignId}>
                      {saving ? 'Saving...' : editingId ? 'Update Mapping' : 'Save Mapping'}
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </Card>
      )}

      {/* Mapped Ads Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading ad mappings...</div>
      ) : mappings.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Link2 className="h-6 w-6" />}
            title="No Ad or Post mappings yet"
            description="Click 'Map New Ad / Post', paste your Meta Ad ID, FB/IG Post link, or post caption, click Fetch & Identify, and pick the matching CeyRaa dress."
            action={
              <Button onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4" /> Map Your First Ad / Post
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {mappings.map((m) => (
            <Card key={m.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {m.platform}
                    </span>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900">{m.name}</h3>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    <Users className="h-3 w-3" /> {m._count?.leads ?? 0} leads
                  </span>
                </div>

                <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
                  <p className="text-[11px] font-medium text-indigo-700">Mapped CeyRaa Product</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {m.primaryDesignName}{' '}
                    <span className="font-mono text-xs text-indigo-600">
                      ({m.primaryDesignCode})
                    </span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        m.freeDelivery
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200/80 text-slate-700'
                      }`}
                    >
                      {m.freeDelivery ? 'Free Delivery' : 'Delivery: LKR 450'}
                    </span>
                    {m.discountText && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                        {m.discountText}
                      </span>
                    )}
                    {m.multiBuyOfferText && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        {m.multiBuyOfferText}
                      </span>
                    )}
                  </div>
                </div>

                <dl className="mt-3 space-y-1 text-xs text-slate-600">
                  {m.adId && (
                    <div className="flex justify-between gap-2">
                      <dt className="shrink-0 text-slate-400">Meta Ad ID:</dt>
                      <dd className="break-all text-right font-mono">{m.adId}</dd>
                    </div>
                  )}
                  {m.referralSourceUrl && (
                    <div className="break-all text-[11px] text-slate-500">
                      Post URL: <span className="font-mono">{m.referralSourceUrl}</span>
                    </div>
                  )}
                  {m.headlineKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {m.headlineKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </dl>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <Button variant="outline" size="sm" onClick={() => handleEdit(m)}>
                  Edit
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(m.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
