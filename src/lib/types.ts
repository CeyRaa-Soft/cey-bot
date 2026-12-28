export type UserRole = 'ADMIN' | 'MANAGER' | 'AGENT'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: UserRole
}

export type LeadStatus =
  | 'NEW_LEAD'
  | 'INTERESTED'
  | 'QUALIFIED'
  | 'CONSIDERING'
  | 'FOLLOW_UP_REQUIRED'
  | 'ORDER_PENDING'
  | 'ORDER_CONFIRMED'
  | 'LOST'
  | 'NO_RESPONSE'

export const ALL_LEAD_STATUSES: LeadStatus[] = [
  'NEW_LEAD',
  'INTERESTED',
  'QUALIFIED',
  'CONSIDERING',
  'FOLLOW_UP_REQUIRED',
  'ORDER_PENDING',
  'ORDER_CONFIRMED',
  'LOST',
  'NO_RESPONSE'
]

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { label: string; color: string; dot: string }
> = {
  NEW_LEAD: { label: 'New Lead', color: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
  INTERESTED: { label: 'Interested', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  QUALIFIED: { label: 'Qualified', color: 'bg-violet-50 text-violet-700 border-violet-200', dot: 'bg-violet-500' },
  CONSIDERING: { label: 'Considering', color: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  FOLLOW_UP_REQUIRED: { label: 'Follow-up Required', color: 'bg-orange-50 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
  ORDER_PENDING: { label: 'Order Pending', color: 'bg-yellow-50 text-yellow-800 border-yellow-300', dot: 'bg-yellow-500' },
  ORDER_CONFIRMED: { label: 'Order Confirmed', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  LOST: { label: 'Lost', color: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  NO_RESPONSE: { label: 'No Response', color: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' }
}

export interface NormalizedProduct {
  id: string
  code: string
  name: string
  categoryId: string
  categoryName: string
  wardrobeType?: string | null
  customCollection?: string | null
  availableColors: string[]
  availableSizes: string[]
  inStockSizes: string[]
  totalStock: number
  minPrice: number
  maxPrice: number
  offer?: {
    active: boolean
    discountPercentage: number
    originalPrice: number
    offerPrice: number
  } | null
  images: Array<{ color: string; url: string }>
  mediaVideoUrl?: string | null
  sizeChartText?: string | null
  sizeChartImageUrl?: string | null
  variants: Array<{
    id: string
    color: string
    totalStock: number
    sizes: Array<{ size: string; quantity: number; unitPrice: number; effectivePrice: number }>
  }>
}

export interface AdProductMapping {
  id: string
  name: string
  platform: 'FACEBOOK' | 'INSTAGRAM' | 'META' | 'OTHER'
  adId?: string | null
  campaignId?: string | null
  campaignName?: string | null
  adSetId?: string | null
  referralSourceUrl?: string | null
  headlineKeywords: string[]
  primaryDesignId: string
  primaryDesignCode: string
  primaryDesignName: string
  secondaryDesignIds: string[]
  freeDelivery?: boolean
  discountText?: string | null
  multiBuyOfferText?: string | null
  customGreeting?: string | null
  promoNotes?: string | null
  isActive: boolean
  createdAt: string
  _count?: { leads: number }
}

export function formatCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount || 0)
  return `LKR ${num.toLocaleString('en-LK')}`
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000)
  if (diffSec < 60) return 'Just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return d.toLocaleDateString('en-LK', { month: 'short', day: 'numeric' })
}
