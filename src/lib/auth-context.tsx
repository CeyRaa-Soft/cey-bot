'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { apiFetch, consumeHashAuthToken, getStoredToken, setStoredToken } from './api'
import { AuthUser } from './types'

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => undefined,
  logout: () => undefined
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const hashToken = consumeHashAuthToken()
    const token = hashToken || getStoredToken()
    if (!token) {
      setLoading(false)
      if (pathname !== '/login') {
        router.replace('/login')
      }
      return
    }

    apiFetch<AuthUser>('/api/auth/me')
      .then((u) => {
        setUser(u)
      })
      .catch(() => {
        setStoredToken(null)
        if (pathname !== '/login') router.replace('/login')
      })
      .finally(() => setLoading(false))
  }, [pathname, router])

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    })
    setStoredToken(res.token)
    setUser(res.user)
    router.replace('/')
  }

  const logout = () => {
    setStoredToken(null)
    setUser(null)
    router.replace('/login')
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
