import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'

import { Spinner } from '@/components/ui/misc'
import { homePath, useAuth } from '@/lib/auth'
import type { Me } from '@/lib/types'

/** Signed-in users only; sends a temporary password straight to the change screen. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, me } = useAuth()
  const location = useLocation()
  if (status === 'loading') {
    return (
      <div className="grid min-h-full place-items-center">
        <Spinner label="Opening Exam Assistant..." />
      </div>
    )
  }
  if (status === 'signed-out' || !me) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (me.must_change_password && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }
  return children
}

/** Hides screens a role may not use. (The backend enforces this independently.) */
export function RequireRole({
  allow,
  children,
}: {
  allow: (me: Me) => boolean
  children: ReactNode
}) {
  const { me } = useAuth()
  if (!me) return null
  return allow(me) ? children : <Navigate to={homePath(me)} replace />
}

export function HomeRedirect() {
  const { me } = useAuth()
  return me ? <Navigate to={homePath(me)} replace /> : <Navigate to="/login" replace />
}
