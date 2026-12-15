/**
 * components/Layout.jsx
 * ------------------------------------------------------------
 * Daxil olmuş istifadəçi üçün əsas karkas: sol menyu + məzmun.
 * Mobil ekranda (900px-dən dar) menyu yuxarıdakı düymə ilə açılır.
 */
import { Suspense, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useLogoutMutation } from '../api/authApi'
import { useAuth } from '../hooks/useAuth'
import logo from '../assets/logo.svg'
import Avatar from './Avatar'
import { ErrorBoundary } from './ErrorBoundary'
import Icon from './Icon'
import { PageLoader } from './Spinner'

const NAV = [
  { to: '/', label: 'Ana səhifə', icon: 'home', end: true },
  { to: '/projects', label: 'Layihələr', icon: 'folder' },
  { to: '/tasks', label: 'Tapşırıqlar', icon: 'checklist' },
  { to: '/profile', label: 'Profil', icon: 'user' },
]

const brandClass =
  'inline-flex items-center gap-2.5 text-[17px] font-bold tracking-tight text-ink no-underline hover:no-underline'

const navLinkClass = ({ isActive }) =>
  `flex min-h-10 items-center gap-[11px] rounded-[7px] px-3 font-medium no-underline hover:no-underline ${
    isActive ? 'bg-accent-soft text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
  }`

export default function Layout() {
  const { user, isAdmin } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [logout, { isLoading: loggingOut }] = useLogoutMutation()
  const navigate = useNavigate()
  const location = useLocation()

  const items = isAdmin ? [...NAV, { to: '/users', label: 'İstifadəçilər', icon: 'users' }] : NAV
  const closeMenu = () => setMenuOpen(false)

  async function handleLogout() {
    await logout()
      .unwrap()
      .catch(() => {}) // server cavab verməsə də lokal çıxış olur
    navigate('/login', { replace: true })
  }

  return (
    <div className="grid min-h-screen grid-cols-[minmax(0,1fr)] min-[900px]:grid-cols-[248px_minmax(0,1fr)]">
      {/* Mobil üst panel */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-surface px-2.5 min-[900px]:hidden">
        <button type="button" className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Menyunu aç">
          <Icon name="menu" />
        </button>
        <Link to="/" className={brandClass} onClick={closeMenu}>
          <img src={logo} alt="" width="26" height="26" />
          TaskFlow
        </Link>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 min-[900px]:hidden" onClick={closeMenu} aria-hidden="true" />
      )}

      {/* Sol menyu */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(280px,85vw)] flex-col border-r border-line bg-surface px-3.5 py-[18px] shadow-pop transition-transform duration-200 min-[900px]:sticky min-[900px]:top-0 min-[900px]:z-auto min-[900px]:h-screen min-[900px]:w-auto min-[900px]:translate-x-0 min-[900px]:shadow-none ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-1.5 pb-[18px]">
          <Link to="/" className={brandClass} onClick={closeMenu}>
            <img src={logo} alt="" width="28" height="28" />
            TaskFlow
          </Link>
          <button type="button" className="icon-btn min-[900px]:hidden" onClick={closeMenu} aria-label="Menyunu bağla">
            <Icon name="x" />
          </button>
        </div>

        <nav className="grid gap-[3px]" aria-label="Əsas menyu">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass} onClick={closeMenu}>
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto flex items-center gap-2.5 border-t border-line px-1.5 pt-3">
          <Avatar name={user?.name} size={36} />
          <div className="grid min-w-0 flex-1">
            <strong className="truncate">{user?.name}</strong>
            <span className="truncate text-[12.5px] text-ink-3">{user?.email}</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="Çıxış"
            title="Çıxış"
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <main className="min-w-0">
        {/* Səhifədə xəta olsa menyu işləməyə davam edir; başqa səhifəyə keçəndə xəta ekranı bağlanır */}
        <ErrorBoundary resetKey={location.pathname} compact>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  )
}