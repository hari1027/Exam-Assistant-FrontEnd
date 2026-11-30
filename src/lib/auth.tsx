import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

import { api, connectSession, refreshSession, setAccessToken } from '@/lib/api'
import type { Me, Role, TokenResponse } from '@/lib/types'

type Status = 'loading' | 'signed-out' | 'signed-in'

type AuthValue = {
  status: Status
  me: Me | null
  login: (username: string, password: string) => Promise<Me>
  logout: (everywhere?: boolean) => Promise<void>
  changePassword: (current: string, next: string) => Promise<Me>
  switchSchool: (schoolId: string) => Promise<void>
  hasRole: (...roles: Role[]) => boolean
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<Status>('loading')
  const [me, setMe] = useState<Me | null>(null)

  const accept = useCallback((session: TokenResponse) => {
    setAccessToken(session.access_token)
    setMe(session.me)
    setStatus('signed-in')
  }, [])

  const clear = useCallback(() => {
    setAccessToken(null)
    setMe(null)
    setStatus('signed-out')
    queryClient.clear() // never show one person's data to the next
  }, [queryClient])

  // Restore the session from the refresh cookie when the app opens.
  useEffect(() => {
    connectSession({ refreshed: accept, ended: clear })
    refreshSession().then((session) => {
      if (!session) clear()
    })
  }, [accept, clear])

  const login = async (username: string, password: string) => {
    const session = await api<TokenResponse>('/auth/login', {
      method: 'POST',
      json: { username, password },
    })
    queryClient.clear()
    accept(session)
    return session.me
  }

  const logout = async (everywhere = false) => {
    try {
      await api(`/auth/logout${everywhere ? '?everywhere=true' : ''}`, { method: 'POST' })
    } finally {
      clear()
    }
  }

  const changePassword = async (current: string, next: string) => {
    const session = await api<TokenResponse>('/auth/change-password', {
      method: 'POST',
      json: { current_password: current, new_password: next },
    })
    accept(session)
    return session.me
  }

  const switchSchool = async (schoolId: string) => {
    const session = await api<TokenResponse>('/auth/switch-school', {
      method: 'POST',
      json: { school_id: schoolId },
    })
    queryClient.clear() // the other school's data must not linger
    accept(session)
  }

  const hasRole = (...roles: Role[]) => !!me && roles.some((r) => me.roles.includes(r))

  return (
    <AuthContext value={{ status, me, login, logout, changePassword, switchSchool, hasRole }}>
      {children}
    </AuthContext>
  )
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}

/** Where each kind of user lands after login. */
export function homePath(me: Me): string {
  if (me.must_change_password) return '/change-password'
  if (me.is_master_admin) return '/admin'
  if (me.roles.includes('school_admin')) return '/school'
  if (me.roles.includes('teacher')) return '/teacher'
  if (me.roles.includes('parent')) return '/parent'
  return '/login'
}
