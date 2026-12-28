const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '')

const TOKEN_KEY = 'ceybot_auth_token'

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined)
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  // Normalize all /api/* paths onto CeyRaa-backend's /api/bot/* namespace
  const normalizedPath =
    path.startsWith('/api/bot') ? path : path.startsWith('/api/') ? `/api/bot${path.slice(4)}` : path

  const res = await fetch(`${API_BASE}${normalizedPath}`, {
    ...options,
    headers
  })

  if (res.status === 401 && typeof window !== 'undefined' && !path.includes('/auth/login')) {
    setStoredToken(null)
    window.location.href = '/login'
    throw new Error('Session expired')
  }

  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await res.json()
    : await res.text()

  if (!res.ok) {
    const message =
      (typeof data === 'object' && (data?.error || data?.message)) ||
      (typeof data === 'string' && data) ||
      `Request failed (${res.status})`
    throw new Error(message)
  }

  return data as T
}

export function getApiBaseUrl(): string {
  return API_BASE
}

export function consumeHashAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  const hash = window.location.hash || ''
  const match = hash.match(/auth_token=([^&]+)/)
  if (!match?.[1]) return null
  const token = decodeURIComponent(match[1])
  setStoredToken(token)
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  return token
}

export function buildAdminHubSsoUrl(path = '/customer-orders'): string {
  const base = (
    process.env.NEXT_PUBLIC_ADMIN_HUB_URL || 'https://ceyraa-admin.vercel.app'
  ).replace(/\/+$/, '')
  const token = getStoredToken()
  return token ? `${base}${path}#auth_token=${encodeURIComponent(token)}` : `${base}${path}`
}
