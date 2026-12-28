import { apiFetch } from './api'

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export async function registerPwaServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register('/sw.js')
  } catch {
    return null
  }
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null
  const reg = await navigator.serviceWorker.ready
  return reg.pushManager.getSubscription()
}

export async function enablePhonePushNotifications(): Promise<{ ok: boolean; error?: string }> {
  if (!isPushSupported()) {
    return {
      ok: false,
      error: 'Push notifications require Chrome/Edge or iOS Safari (added to Home Screen first).'
    }
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    return { ok: false, error: 'Notification permission was denied in browser settings.' }
  }

  const keyRes = await apiFetch<{ configured: boolean; publicKey: string | null }>(
    '/api/bot/notifications/vapid-public-key'
  )
  if (!keyRes.configured || !keyRes.publicKey) {
    return {
      ok: false,
      error: 'VAPID keys not yet added to CeyRaa-backend Vercel Environment Variables.'
    }
  }

  const reg = (await registerPwaServiceWorker()) || (await navigator.serviceWorker.ready)
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    const appServerKey = urlBase64ToUint8Array(keyRes.publicKey)
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: appServerKey.buffer as ArrayBuffer
    })
  }

  const json = sub.toJSON()
  await apiFetch('/api/bot/notifications/subscribe', {
    method: 'POST',
    body: JSON.stringify({
      endpoint: json.endpoint,
      keys: json.keys
    })
  })

  return { ok: true }
}

export async function disablePhonePushNotifications(): Promise<void> {
  const sub = await getCurrentPushSubscription()
  if (!sub) return
  await apiFetch('/api/bot/notifications/unsubscribe', {
    method: 'POST',
    body: JSON.stringify({ endpoint: sub.endpoint })
  }).catch(() => undefined)
  await sub.unsubscribe().catch(() => undefined)
}
