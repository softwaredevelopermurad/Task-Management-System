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

// Qoruyucular uşaq marşrutları (<Outlet />) yalnız şərt ödənəndə göstərir, yoxsa yönləndirir.
export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()

  // Tətbiq yenicə açılıb, sessiya refresh ilə bərpa olunur — qərar vermək hələ tezdir, gözləyirik.
  if (status === 'checking') return <PageLoader label="Sessiya yoxlanılır…" />
  if (status !== 'authenticated') {
    // Girişdən sonra istifadəçini getmək istədiyi səhifəyə qaytarırıq
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

// Daxil olmuş istifadəçi login/register səhifəsinə girməsin — gəldiyi yerə və ya ana səhifəyə göndərilir.
export function GuestRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'checking') return <PageLoader label="Sessiya yoxlanılır…" />
  // location.state?.from — ProtectedRoute-un yadda saxladığı ünvan (məs. /projects/123).
  if (status === 'authenticated') return <Navigate to={location.state?.from ?? '/'} replace />

  // Suspense — login/register səhifələri lazy yüklənəndə, hazır olana qədər PageLoader.
  return (
    <Suspense fallback={<PageLoader />}>
      <Outlet />
    </Suspense>
  )
}

// Admin deyilsə ana səhifəyə. Adətən ProtectedRoute-un içində yerləşdirilir, ona görə "checking" yoxlaması yoxdur.
export function AdminRoute() {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <Navigate to="/" replace />
  return <Outlet />
}