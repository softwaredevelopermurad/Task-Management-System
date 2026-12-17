/**
 * components/Layout.jsx
 * ------------------------------------------------------------
 * Daxil olmuş istifadəçi üçün əsas karkas: sol menyu + məzmun "vərəqi".
 *  - Menyuda üzv olduğunuz aktiv layihələrə birbaşa keçid var
 *  - Hesab (profil, tema, çıxış) menyunun aşağısındadır
 *  - Mobil ekranda (900px-dən dar) menyu yuxarıdakı düymə ilə açılır, Esc ilə bağlanır
 */
import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useLogoutMutation } from '../api/authApi'
import { useGetProjectsQuery } from '../api/projectsApi'
import { useAuth } from '../hooks/useAuth'
import Avatar, { ProjectMark } from './Avatar'
import { ErrorBoundary } from './ErrorBoundary'
import Icon, { Logo } from './Icon'
import { ThemeSwitch } from './Segmented'
import { PageLoader } from './Spinner'

const NAV = [
  { to: '/', label: 'Ana səhifə', icon: 'home', end: true },
  { to: '/tasks', label: 'Tapşırıqlar', icon: 'checklist' },
  { to: '/projects', label: 'Layihələr', icon: 'folder', end: true },
]

const SIDEBAR_PROJECTS = 7

const navLinkClass = ({ isActive }) =>
  `group flex min-h-9 items-center gap-2.5 rounded-control px-2.5 text-[14px] font-medium no-underline transition-colors hover:no-underline ${
    isActive
      ? 'bg-surface text-ink shadow-card ring-1 ring-line'
      : 'text-ink-2 hover:bg-surface-3 hover:text-ink'
  }`

function SidebarGroup({ label, action, children }) {
  return (
    <div className="grid gap-0.5">
      <div className="flex h-8 items-center justify-between pr-1 pl-2.5">
        <span className="text-[12.5px] font-medium text-ink-3">{label}</span>
        {action}
      </div>
      {children}
    </div>
  )
}

export default function Layout() {
  const { user, isAdmin } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [logout, { isLoading: loggingOut }] = useLogoutMutation()
  const navigate = useNavigate()
  const location = useLocation()

  // Tasks səhifəsi ilə eyni sorğu — keş paylaşılır, əlavə sorğu getmir
  const { data: projectsData } = useGetProjectsQuery({ limit: 100, sort: 'name' })
  const projects = (projectsData?.projects ?? []).filter((p) => p.status !== 'archived')

  const closeMenu = () => setMenuOpen(false)

  // Mobil menyu: Esc ilə bağlanır, açıq olanda arxadakı səhifə sürüşmür
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.classList.add('modal-open')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('modal-open')
    }
  }, [menuOpen])

  async function handleLogout() {
    await logout()
      .unwrap()
      .catch(() => {}) // server cavab verməsə də lokal çıxış olur
    navigate('/login', { replace: true })
  }

  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] min-[900px]:grid-cols-[264px_minmax(0,1fr)]">
      {/* Mobil üst panel */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-1.5 border-b border-line bg-surface/85 px-2 backdrop-blur-md min-[900px]:hidden">
        <button type="button" className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Menyunu aç">
          <Icon name="menu" />
        </button>
        <Link to="/" className="no-underline hover:no-underline" onClick={closeMenu}>
          <Logo size={26} />
        </Link>
        <Link to="/profile" className="ml-auto rounded-full p-1" aria-label="Profil">
          <Avatar name={user?.name} size={30} />
        </Link>
      </header>

      {menuOpen && (
        <div
          className="fixed inset-0 z-40 animate-fade bg-[rgb(8_14_13/45%)] backdrop-blur-[2px] min-[900px]:hidden"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}

      {/* Sol menyu */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(292px,86vw)] flex-col bg-paper shadow-pop transition-transform duration-200 ease-out min-[900px]:sticky min-[900px]:top-0 min-[900px]:z-auto min-[900px]:h-dvh min-[900px]:w-auto min-[900px]:translate-x-0 min-[900px]:shadow-none ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Əsas menyu"
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Link to="/" className="no-underline hover:no-underline" onClick={closeMenu}>
            <Logo />
          </Link>
          <button type="button" className="icon-btn min-[900px]:hidden" onClick={closeMenu} aria-label="Menyunu bağla">
            <Icon name="x" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-3 pb-4 scrollbar-thin">
          <nav className="grid gap-0.5">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass} onClick={closeMenu}>
                {({ isActive }) => (
                  <>
                    <Icon name={item.icon} size={18} className={isActive ? 'text-accent' : ''} />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <SidebarGroup
            label="Layihələrim"
            action={
              <Link
                to="/projects?new=1"
                className="icon-btn icon-btn-sm"
                onClick={closeMenu}
                aria-label="Yeni layihə"
                title="Yeni layihə"
              >
                <Icon name="plus" size={16} />
              </Link>
            }
          >
            {projects.slice(0, SIDEBAR_PROJECTS).map((p) => (
              <NavLink key={p._id} to={`/projects/${p._id}`} className={navLinkClass} onClick={closeMenu}>
                <ProjectMark name={p.name} size={20} />
                <span className="truncate">{p.name}</span>
              </NavLink>
            ))}
            {projects.length === 0 && <p className="px-2.5 py-1 text-[13px] text-ink-3">Hələ layihə yoxdur</p>}
            {projects.length > SIDEBAR_PROJECTS && (
              <Link
                to="/projects"
                className="px-2.5 py-1.5 text-[13px] font-medium text-ink-2 no-underline hover:text-ink hover:no-underline"
                onClick={closeMenu}
              >
                Hamısı ({projects.length})
              </Link>
            )}
          </SidebarGroup>

          {isAdmin && (
            <SidebarGroup label="İdarəetmə">
              <NavLink to="/users" className={navLinkClass} onClick={closeMenu}>
                {({ isActive }) => (
                  <>
                    <Icon name="users" size={18} className={isActive ? 'text-accent' : ''} />
                    İstifadəçilər
                  </>
                )}
              </NavLink>
            </SidebarGroup>
          )}
        </div>

        {/* Hesab */}
        <div className="grid shrink-0 gap-2 border-t border-line p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between pl-2.5">
            <span className="text-[12.5px] font-medium text-ink-3">Tema</span>
            <ThemeSwitch />
          </div>
          <div className="flex items-center gap-1">
            <NavLink
              to="/profile"
              onClick={closeMenu}
              className={({ isActive }) =>
                `flex min-w-0 flex-1 items-center gap-2.5 rounded-control p-1.5 no-underline hover:no-underline ${
                  isActive ? 'bg-surface shadow-card ring-1 ring-line' : 'hover:bg-surface-3'
                }`
              }
            >
              <Avatar name={user?.name} size={34} />
              <span className="grid min-w-0 leading-tight">
                <strong className="truncate text-[14px] font-semibold text-ink">{user?.name}</strong>
                <span className="truncate text-[12.5px] text-ink-3">{user?.email}</span>
              </span>
            </NavLink>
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
        </div>
      </aside>

      <main className="min-w-0 min-[900px]:py-2 min-[900px]:pr-2">
        <div className="min-h-[calc(100dvh-56px)] bg-surface min-[900px]:min-h-[calc(100dvh-16px)] min-[900px]:rounded-sheet min-[900px]:border min-[900px]:border-line min-[900px]:shadow-card">
          {/* Səhifədə xəta olsa menyu işləməyə davam edir; başqa səhifəyə keçəndə xəta ekranı bağlanır */}
          <ErrorBoundary resetKey={location.pathname} compact>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
    </div>
  )
}