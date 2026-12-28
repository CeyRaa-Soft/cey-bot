'use client'

import React, { useEffect, useState } from 'react'
import { CheckCircle2, ExternalLink, RefreshCw, ShoppingBag, XCircle } from 'lucide-react'
import { apiFetch, buildAdminHubSsoUrl } from '@/lib/api'
import { formatCurrency } from '@/lib/types'
import { Button, Card, EmptyState, PageHeader } from '@/components/ui/primitives'

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([])
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [syncingId, setSyncingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')

  const loadOrders = async () => {
    setLoading(true)
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : ''
      const data = await apiFetch<any[]>(`/api/orders${qs}`)
      setOrders(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [statusFilter])

  const syncToCeyRaa = async (id: string) => {
    setSyncingId(id)
    setFeedback('')
    try {
      const res = await apiFetch<any>(`/api/orders/${id}/sync`, { method: 'POST' })
      if (res.success) {
        setFeedback(`Order synced & confirmed in CeyRaa! External ID: ${res.order.externalOrderId}`)
      } else {
        setFeedback(`CeyRaa sync failed: ${res.error}`)
      }
      await loadOrders()
    } catch (e: any) {
      setFeedback(e.message)
    } finally {
      setSyncingId(null)
    }
  }

  const cancelOrder = async (id: string) => {
    if (!confirm('Mark this order as cancelled?')) return
    await apiFetch(`/api/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'CANCELLED' })
    })
    await loadOrders()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders Management"
        subtitle="Track AI-collected pending orders and confirmed orders synced directly to CeyRaa backend"
        actions={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Order Statuses</option>
            <option value="PENDING_CONFIRMATION">Pending Confirmation</option>
            <option value="CONFIRMED">Confirmed in CeyRaa</option>
            <option value="SYNC_FAILED">Sync Failed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        }
      />

      {feedback && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-medium text-indigo-800">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading orders...</div>
      ) : orders.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" />}
            title="No WhatsApp orders yet"
            description="When the AI collects customer name, phone, address, product, colour, size, and quantity, orders are submitted directly to CeyRaa or queued here as Pending Confirmation."
          />
        </Card>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {orders.map((o) => {
              const items = Array.isArray(o.items) ? o.items : []
              return (
                <Card
                  key={o.id}
                  className={`p-4 space-y-3 ${
                    o.status === 'PENDING_CONFIRMATION' ? 'border-rose-300 bg-rose-50/40' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-slate-900">
                        {o.externalOrderId || o.orderNumber}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        By {o.createdByType} · {new Date(o.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        o.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : o.status === 'PENDING_CONFIRMATION'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {o.status === 'CONFIRMED' && <CheckCircle2 className="h-3 w-3" />}
                      {o.status}
                    </span>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-2.5 text-xs space-y-0.5">
                    <p className="font-semibold text-slate-900">
                      {o.customerName} · {o.phone1}
                    </p>
                    <p className="text-slate-600 break-words">{o.deliveryAddress}</p>
                  </div>

                  <div className="text-xs space-y-1">
                    {items.map((it: any, idx: number) => (
                      <div key={idx} className="text-slate-700">
                        <strong>{it.designCode}</strong> {it.designName} · {it.color} / {it.size} ×{' '}
                        {it.quantity}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                    <span className="font-bold text-slate-900">
                      {formatCurrency(o.totalAmount)}
                    </span>
                    <span className="text-slate-500">
                      {o.isAlreadyPaid ? 'Prepaid' : `COD: ${formatCurrency(o.totalPayable)}`}
                    </span>
                  </div>

                  {o.syncError && (
                    <p className="text-[11px] text-rose-600 break-words">{o.syncError}</p>
                  )}

                  {!o.syncedToBackend && o.status !== 'CANCELLED' ? (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => syncToCeyRaa(o.id)}
                        disabled={syncingId === o.id}
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${syncingId === o.id ? 'animate-spin' : ''}`}
                        />
                        Confirm in CeyRaa
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => cancelOrder(o.id)}>
                        <XCircle className="h-4 w-4 text-rose-600" />
                      </Button>
                    </div>
                  ) : o.syncedToBackend ? (
                    <a
                      href={buildAdminHubSsoUrl('/customer-orders')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      View in Admin Hub <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </Card>
              )
            })}
          </div>

          {/* Desktop Table */}
          <Card className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Order Ref</th>
                  <th className="px-4 py-3">Customer & Delivery</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total / COD</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">CeyRaa Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const items = Array.isArray(o.items) ? o.items : []
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-bold text-slate-900">
                          {o.externalOrderId || o.orderNumber}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          By {o.createdByType} · {new Date(o.createdAt).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-slate-900">{o.customerName}</p>
                        <p className="text-slate-600">{o.phone1}</p>
                        <p className="max-w-xs truncate text-slate-500">{o.deliveryAddress}</p>
                      </td>
                      <td className="px-4 py-3 text-xs space-y-1">
                        {items.map((it: any, idx: number) => (
                          <div key={idx}>
                            <strong>{it.designCode}</strong> {it.designName} · {it.color} /{' '}
                            {it.size} × {it.quantity}
                          </div>
                        ))}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-bold text-slate-900">{formatCurrency(o.totalAmount)}</p>
                        <p className="text-slate-500">
                          {o.isAlreadyPaid ? 'Prepaid' : `COD: ${formatCurrency(o.totalPayable)}`}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            o.status === 'CONFIRMED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : o.status === 'PENDING_CONFIRMATION'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {o.status === 'CONFIRMED' && <CheckCircle2 className="h-3 w-3" />}
                          {o.status}
                        </span>
                        {o.syncError && (
                          <p className="mt-1 max-w-xs text-[11px] text-rose-600">{o.syncError}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!o.syncedToBackend && o.status !== 'CANCELLED' ? (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => syncToCeyRaa(o.id)}
                              disabled={syncingId === o.id}
                            >
                              <RefreshCw
                                className={`h-3.5 w-3.5 ${syncingId === o.id ? 'animate-spin' : ''}`}
                              />
                              Confirm in CeyRaa
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => cancelOrder(o.id)}>
                              <XCircle className="h-4 w-4 text-rose-600" />
                            </Button>
                          </div>
                        ) : o.syncedToBackend ? (
                          <a
                            href={buildAdminHubSsoUrl('/customer-orders')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            View in Admin Hub <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  )
}
