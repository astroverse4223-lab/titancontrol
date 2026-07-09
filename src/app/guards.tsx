import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth-store'
import type { Role } from '@shared/types/models'
import { EmptyState } from '@/components/ui/EmptyState'
import { FiLock } from 'react-icons/fi'

/** Blocks unauthenticated access, redirecting to the login screen. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const status = useAuthStore((s) => s.status)
  const location = useLocation()

  if (status === 'unauthenticated') {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }
  return <>{children}</>
}

/** Restricts a route to specific roles (RBAC). */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const user = useAuthStore((s) => s.user)
  if (!user || !roles.includes(user.role)) {
    return (
      <EmptyState
        icon={<FiLock />}
        title="Access restricted"
        message={`This area requires one of the following roles: ${roles.join(', ')}.`}
      />
    )
  }
  return <>{children}</>
}
