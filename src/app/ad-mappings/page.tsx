'use client'

import React, { useEffect, useState } from 'react'
import {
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

export default function AdMappingsPage() {
  const [mappings, setMappings] = useState<AdProductMapping[]>([])
  const [catalog, setCatalog] = useState<NormalizedProduct[]>([])
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'live' | 'offline'>('loading')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [productSearch, setProductSearch] = useState('')
  const [error, setError] = useState('')

  // Form fields
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [platform, setPlatform] = useState<'FACEBOOK' | 'INSTAGRAM' | 'META' | 'OTHER'>('META')
  const [adId, setAdId] = useState('')
  const [campaignId, setCampaignId] = useState('')
  const [campaignName, setCampaignName] = useState('')
  const [referralSourceUrl, setReferralSourceUrl] = useState('')
  const [headlineKeywords, setHeadlineKeywords] = useState('')
  const [primaryDesignId, setPrimaryDesignId] = useState('')
  const [primaryDesignCode, setPrimaryDesignCode] = useState('')
  const [primaryDesignName, setPrimaryDesignName] = useState('')
  const [customGreeting, setCustomGreeting] = useState('')
  const [promoNotes, setPromoNotes] = useState('')
  const [saving, setSaving] = useState(false)

  // Live resolution tester
  const [testAdId, setTestAdId] = useState('')
  const [testHeadline, setTestHeadline] = useState('')
  const [testResult, setTestResult] = useState<any>(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const data = await apiFetch<AdProductMapping[]>('/api/ad-mappings')
      setMappings(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const loadCatalog = async (refresh = false) => {
    setCatalogStatus('loading')
    try {
      const products = await apiFetch<NormalizedProduct[]>(
        `/api/products/designs${refresh ? '?refresh=true' : ''}`
      )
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
    setName('')
    setPlatform('META')
    setAdId('')
    setCampaignId('')
    setCampaignName('')
    setReferralSourceUrl('')
    setHeadlineKeywords('')
    setPrimaryDesignId('')
    setPrimaryDesignCode('')
    setPrimaryDesignName('')
    setCustomGreeting('')
    setPromoNotes('')
  }

  const selectCeyRaaProduct = (p: NormalizedProduct) => {
    setPrimaryDesignId(p.id)
    setPrimaryDesignCode(p.code)
    setPrimaryDesignName(p.name)
    if (!name) setName(`${p.name} (${p.code}) Ad`)
  }

  const handleEdit = (m: AdProductMapping) => {
    setEditingId(m.id)
    setName(m.name)
    setPlatform(m.platform)
    setAdId(m.adId || '')
    setCampaignId(m.campaignId || '')
    setCampaignName(m.campaignName || '')
    setReferralSourceUrl(m.referralSourceUrl || '')
    setHeadlineKeywords((m.headlineKeywords || []).join(', '))
    setPrimaryDesignId(m.primaryDesignId)
    setPrimaryDesignCode(m.primaryDesignCode)
    setPrimaryDesignName(m.primaryDesignName)
    setCustomGreeting(m.customGreeting || '')
    setPromoNotes(m.promoNotes || '')
    setShowForm(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        name,
        platform,
        adId: adId.trim() || null,
        campaignId: campaignId.trim() || null,
        campaignName: campaignName.trim() || null,
        referralSourceUrl: referralSourceUrl.trim() || null,
        headlineKeywords: headlineKeywords
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        primaryDesignId: primaryDesignId.trim(),
        primaryDesignCode: primaryDesignCode.trim(),
        primaryDesignName: primaryDesignName.trim(),
        customGreeting: customGreeting.trim() || null,
        promoNotes: promoNotes.trim() || null,
        isActive: true
      }

      if (editingId) {
        await apiFetch(`/api/ad-mappings/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        })
      } else {
        await apiFetch('/api/ad-mappings', {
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
    await apiFetch(`/api/ad-mappings/${id}`, { method: 'DELETE' })
    await loadData()
  }

  const handleTestResolve = async () => {
    const res = await apiFetch('/api/ad-mappings/test-resolve', {
      method: 'POST',
      body: JSON.stringify({
        adId: testAdId.trim() || undefined,
        referralHeadline: testHeadline.trim() || undefined
      })
    })
    setTestResult(res)
  }

  const filteredCatalog = catalog.filter((p) => {
    if (!productSearch.trim()) return true
    const q = productSearch.toLowerCase()
    return (
      p.name.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.categoryName.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ad-to-Product Mapping"
        subtitle="Connect each Facebook / Instagram Click-to-WhatsApp Ad directly to its CeyRaa product so the AI instantly knows prices, stock, photos, and size charts"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => loadCatalog(true)}>
              <RefreshCw className="h-3.5 w-3.5" /> Sync CeyRaa Catalog
            </Button>
            <Button
              size="sm"
              onClick={() => {
                resetForm()
                setShowForm((v) => !v)
              }}
            >
              <Plus className="h-4 w-4" /> New Ad Mapping
            </Button>
          </>
        }
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Create / Edit Modal Card */}
      {showForm && (
        <Card className="p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            {editingId ? 'Edit Ad-to-Product Mapping' : 'Map a Meta Ad to a CeyRaa Product'}
          </h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left: Ad Identification */}
            <div className="space-y-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                1. Meta Ad & Referral Details
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Mapping Label *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Floral Maxi Dress - Avurudu FB Reel Ad"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Platform</label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="META">Facebook & Instagram</option>
                    <option value="FACEBOOK">Facebook</option>
                    <option value="INSTAGRAM">Instagram</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Meta Ad ID (source_id)
                  </label>
                  <input
                    value={adId}
                    onChange={(e) => setAdId(e.target.value)}
                    placeholder="e.g. 1202145678901234"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Campaign Name
                  </label>
                  <input
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="e.g. Avurudu Collection 2026"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Campaign ID (optional)
                  </label>
                  <input
                    value={campaignId}
                    onChange={(e) => setCampaignId(e.target.value)}
                    placeholder="Optional Meta Campaign ID"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Fallback Headline Keywords (comma-separated)
                </label>
                <input
                  value={headlineKeywords}
                  onChange={(e) => setHeadlineKeywords(e.target.value)}
                  placeholder="e.g. floral dress, avurudu maxi, DRS004"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Custom AI Opening Pitch (optional)
                </label>
                <textarea
                  rows={2}
                  value={customGreeting}
                  onChange={(e) => setCustomGreeting(e.target.value)}
                  placeholder="Optional custom greeting for customers clicking this ad..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Ad Promo / Campaign Notes (optional)
                </label>
                <input
                  value={promoNotes}
                  onChange={(e) => setPromoNotes(e.target.value)}
                  placeholder="e.g. Free delivery when ordering 2+ pieces this week!"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Right: Live CeyRaa Product Picker */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                  2. Select Live CeyRaa Product
                </p>
                <span className="text-[11px] text-slate-500">
                  {catalogStatus === 'live'
                    ? `${catalog.length} live designs loaded`
                    : catalogStatus === 'loading'
                      ? 'Loading from CeyRaa...'
                      : 'CeyRaa backend offline — enter ID/Code manually'}
                </span>
              </div>

              {catalogStatus === 'live' && (
                <>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search CeyRaa designs by name, code (e.g. SHRT001), or category..."
                      className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
                    />
                  </div>

                  <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2">
                    {filteredCatalog.map((p) => {
                      const selected = primaryDesignId === p.id
                      return (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => selectCeyRaaProduct(p)}
                          className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left transition-colors ${
                            selected
                              ? 'border-indigo-500 bg-indigo-50'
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
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {p.name}{' '}
                              <span className="font-mono text-xs text-indigo-600">({p.code})</span>
                            </p>
                            <p className="text-xs text-slate-500">
                              {p.categoryName} · {formatCurrency(p.minPrice)} · {p.totalStock} in
                              stock
                            </p>
                          </div>
                          {selected && <CheckCircle2 className="h-5 w-5 text-indigo-600" />}
                        </button>
                      )
                    })}
                    {filteredCatalog.length === 0 && (
                      <p className="py-6 text-center text-xs text-slate-500">
                        No matching designs found in CeyRaa catalog.
                      </p>
                    )}
                  </div>
                </>
              )}

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Design ID *
                  </label>
                  <input
                    required
                    value={primaryDesignId}
                    onChange={(e) => setPrimaryDesignId(e.target.value)}
                    placeholder="des_..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Design Code *
                  </label>
                  <input
                    required
                    value={primaryDesignCode}
                    onChange={(e) => setPrimaryDesignCode(e.target.value)}
                    placeholder="SHRT001"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Design Name *
                  </label>
                  <input
                    required
                    value={primaryDesignName}
                    onChange={(e) => setPrimaryDesignName(e.target.value)}
                    placeholder="Floral Crop Top"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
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
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Mapping' : 'Save Ad Mapping'}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {/* Live Resolution Tester */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Test Ad Referral Resolution (Paste a Meta Ad ID or Ad Headline)
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                value={testAdId}
                onChange={(e) => setTestAdId(e.target.value)}
                placeholder="Meta Ad ID (source_id)..."
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
              <input
                value={testHeadline}
                onChange={(e) => setTestHeadline(e.target.value)}
                placeholder="Or Ad Headline text..."
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <Button variant="secondary" onClick={handleTestResolve}>
            <Sparkles className="h-4 w-4" /> Test Match
          </Button>
        </div>

        {testResult && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
            {testResult.matched ? (
              <p className="text-emerald-700 font-medium">
                Matched mapping &ldquo;{testResult.result.mapping.name}&rdquo; via{' '}
                <span className="font-mono">{testResult.result.matchedBy}</span> → CeyRaa Design{' '}
                <strong>
                  {testResult.result.mapping.primaryDesignName} (
                  {testResult.result.mapping.primaryDesignCode})
                </strong>
                {testResult.result.primaryProduct
                  ? ` · Live Stock: ${testResult.result.primaryProduct.totalStock} · Price: ${formatCurrency(testResult.result.primaryProduct.minPrice)}`
                  : ''}
              </p>
            ) : (
              <p className="text-amber-700">
                No active Ad-to-Product mapping matched that Ad ID or headline.
              </p>
            )}
          </div>
        )}
      </Card>

      {/* Mapped Ads Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading ad mappings...</div>
      ) : mappings.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Link2 className="h-6 w-6" />}
            title="No Ad-to-Product mappings yet"
            description="When you launch a Click-to-WhatsApp ad on Facebook or Instagram, map its Ad ID here to your CeyRaa design so the AI replies with the exact product photos, prices, sizes, and live stock."
            action={
              <Button onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4" /> Create Your First Mapping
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
                </div>

                <dl className="mt-3 space-y-1 text-xs text-slate-600">
                  {m.adId && (
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Meta Ad ID:</dt>
                      <dd className="font-mono">{m.adId}</dd>
                    </div>
                  )}
                  {m.campaignName && (
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Campaign:</dt>
                      <dd className="font-medium">{m.campaignName}</dd>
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
