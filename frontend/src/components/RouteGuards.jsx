/**
 * components/RouteGuards.jsx
 * ------------------------------------------------------------
 * ProtectedRoute — yalnız daxil olmuş istifadəçilər (yoxsa → /login)
 * GuestRoute     — yalnız daxil OLMAMIŞ istifadəçilər (login, register)
 * AdminRoute     — yalnız admin
 */
import { Suspense } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { PageLoader } from './Spinner'

export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'checking') return <PageLoader label="Sessiya yoxlanılır…" />
  if (status !== 'authenticated') {
    // Girişdən sonra istifadəçini getmək istədiyi səhifəyə qaytarırıq
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

export function GuestRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'checking') return <PageLoader label="Sessiya yoxlanılır…" />
  if (status === 'authenticated') return <Navigate to={location.state?.from ?? '/'} replace />

  return (
    <Suspense fallback={<PageLoader />}>
      <Outlet />
    </Suspense>
  )
}

export function AdminRoute() {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <Navigate to="/" replace />
  return <Outlet />
}