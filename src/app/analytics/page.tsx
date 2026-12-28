'use client'

import React, { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { Download } from 'lucide-react'
import { apiFetch, getApiBaseUrl, getStoredToken } from '@/lib/api'
import { formatCurrency } from '@/lib/types'
import { Button, Card, PageHeader } from '@/components/ui/primitives'

export default function AnalyticsPage() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const to = new Date()
    const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000)
    apiFetch(
      `/api/analytics/insights?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`
    )
      .then(setData)
      .finally(() => setLoading(false))
  }, [days])

  const exportCsv = async () => {
    const to = new Date()
    const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000)
    const token = getStoredToken()
    const res = await fetch(
      `${getApiBaseUrl()}/api/bot/analytics/export/leads.csv?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`,
      { headers: token ? { Authorization: `Bearer ${token}` } : {} }
    )
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ceybot-leads-last-${days}d.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Analytics & Insights"
        subtitle="Measure ad ROI, product demand, requested sizes/colours, follow-up effectiveness, and AI vs human conversions"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  className={`rounded-md px-3 py-1.5 font-medium ${
                    days === d ? 'bg-indigo-600 text-white' : 'text-slate-600'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          </div>
        }
      />

      {/* Top Efficiency Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card className="p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-slate-500">Avg First Response</p>
          <p className="mt-1 text-lg sm:text-2xl font-bold text-indigo-700">
            {loading ? '—' : `${data?.avgFirstResponseTimeSec ?? 0}s`}
          </p>
        </Card>
        <Card className="p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-slate-500">Avg Time to Convert</p>
          <p className="mt-1 text-lg sm:text-2xl font-bold text-slate-900">
            {loading ? '—' : `${data?.avgTimeToConversionHours ?? 0}h`}
          </p>
        </Card>
        <Card className="p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-slate-500">AI vs Human Orders</p>
          <p className="mt-1 text-lg sm:text-2xl font-bold text-emerald-700">
            {loading
              ? '—'
              : `${data?.aiVsHuman?.aiOrdersConfirmed ?? 0} AI / ${data?.aiVsHuman?.humanOrdersConfirmed ?? 0} H`}
          </p>
        </Card>
        <Card className="p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-slate-500">Follow-up Conversion</p>
          <p className="mt-1 text-lg sm:text-2xl font-bold text-violet-700">
            {loading ? '—' : `${data?.followUpEffectiveness?.conversionRate ?? 0}%`}
          </p>
        </Card>
      </div>

      {/* Campaign & Ad Performance Table */}
      <Card className="min-w-0 p-4 sm:p-5">
        <h2 className="text-sm font-bold text-slate-900">Advertisement & Campaign Performance</h2>
        <p className="mb-4 text-xs text-slate-500">
          Lead generation, qualification, orders, and revenue by ad source/campaign
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2.5">Campaign / Ad Source</th>
                <th className="px-3 py-2.5">Leads</th>
                <th className="px-3 py-2.5">Qualified</th>
                <th className="px-3 py-2.5">Confirmed Orders</th>
                <th className="px-3 py-2.5">Conversion Rate</th>
                <th className="px-3 py-2.5 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.campaignPerformance || []).map((c: any) => (
                <tr key={c.campaign}>
                  <td className="px-3 py-2.5 font-semibold text-slate-900">{c.campaign}</td>
                  <td className="px-3 py-2.5">{c.leads}</td>
                  <td className="px-3 py-2.5">{c.qualified}</td>
                  <td className="px-3 py-2.5 font-semibold text-emerald-700">{c.orders}</td>
                  <td className="px-3 py-2.5">{c.conversionRate}%</td>
                  <td className="px-3 py-2.5 text-right font-semibold">
                    {formatCurrency(c.revenue)}
                  </td>
                </tr>
              ))}
              {(!data?.campaignPerformance || data.campaignPerformance.length === 0) && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                    No campaign data for this date range yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Product Performance & Demand Charts */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="min-w-0 p-4 sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">Most Requested Sizes</h2>
          <p className="mb-3 text-xs text-slate-500">Customer demand signals across inquiries</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.topSizes || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="size" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Requests" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="min-w-0 p-4 sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">Most Requested Colours</h2>
          <p className="mb-3 text-xs text-slate-500">Top colour preferences extracted by AI</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.topColors || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="color" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Requests" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Product Inquiries Table */}
      <Card className="min-w-0 p-4 sm:p-5">
        <h2 className="text-sm font-bold text-slate-900">Product-wise Inquiries & Conversion</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2.5">Design Code</th>
                <th className="px-3 py-2.5">Product Name</th>
                <th className="px-3 py-2.5">Inquiries</th>
                <th className="px-3 py-2.5">Orders</th>
                <th className="px-3 py-2.5">Conversion</th>
                <th className="px-3 py-2.5 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.productPerformance || []).map((p: any) => (
                <tr key={p.code}>
                  <td className="px-3 py-2.5 font-mono font-bold text-indigo-700">{p.code}</td>
                  <td className="px-3 py-2.5 font-medium text-slate-900">{p.name}</td>
                  <td className="px-3 py-2.5">{p.inquiries}</td>
                  <td className="px-3 py-2.5">{p.orders}</td>
                  <td className="px-3 py-2.5">{p.conversionRate}%</td>
                  <td className="px-3 py-2.5 text-right font-semibold">
                    {formatCurrency(p.revenue)}
                  </td>
                </tr>
              ))}
              {(!data?.productPerformance || data.productPerformance.length === 0) && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                    No product inquiry data recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
