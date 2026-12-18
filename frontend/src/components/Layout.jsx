/**
 * components/Layout.jsx
 * ------------------------------------------------------------
 * Daxil olmuş istifadəçi üçün əsas karkas: sol menyu + məzmun "vərəqi".
 *  - Menyuda üzv olduğunuz aktiv layihələrə birbaşa keçid var
 *  - Hesab (profil, tema, çıxış) menyunun aşağısındadır
 *  - Mobil ekranda (900px-dən dar) menyu yuxarıdakı düymə ilə açılır, Esc ilə bağlanır
 */
// Suspense — lazy yüklənən səhifə hazır olana qədər "fallback" (yükləmə göstəricisi) göstərir.
import { Suspense, useEffect, useState } from 'react'
// NavLink — aktiv olduğunu özü bilən Link. Outlet — iç-içə marşrutun (child route) çəkildiyi yer.
// useLocation — cari ünvan; useNavigate — koddan başqa səhifəyə keçid.
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useLogoutMutation } from '../api/authApi'
import { useGetProjectsQuery } from '../api/projectsApi'
import { useAuth } from '../hooks/useAuth'
import Avatar, { ProjectMark } from './Avatar'
import { ErrorBoundary } from './ErrorBoundary'
import Icon, { Logo } from './Icon'
import { ThemeSwitch } from './Segmented'
import { PageLoader } from './Spinner'

// Əsas menyu bəndləri. end: true — bənd yalnız ünvan TAM uyğun gələndə aktiv olur.
// "/" end olmasaydı, bütün səhifələrdə aktiv görünərdi (hamısı "/" ilə başlayır).
// "/projects" end olduğu üçün layihənin öz səhifəsində (/projects/123) "Layihələr" aktiv olmur —
// orada menyuda layihənin özü vurğulanır.
const NAV = [
  { to: '/', label: 'Ana səhifə', icon: 'home', end: true },
  { to: '/tasks', label: 'Tapşırıqlar', icon: 'checklist' },
  { to: '/projects', label: 'Layihələr', icon: 'folder', end: true },
]

// Menyuda ən çox neçə layihə göstərilsin; qalanları üçün "Hamısı (N)" linki.
const SIDEBAR_PROJECTS = 7

// NavLink-in className-i funksiya da ola bilər: { isActive } alır və klass qaytarır.
// Aktiv bənd fon, kölgə və nazik çərçivə ilə "qaldırılmış" görünür.
const navLinkClass = ({ isActive }) =>
  `group flex min-h-9 items-center gap-2.5 rounded-control px-2.5 text-[14px] font-medium no-underline transition-colors hover:no-underline ${isActive
    ? 'bg-surface text-ink shadow-card ring-1 ring-line'
    : 'text-ink-2 hover:bg-surface-3 hover:text-ink'
  }`

// SidebarGroup — menyu bölməsi: başlıq (label), sağda istəyə bağlı düymə (action) və bəndlər (children).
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

// ─────────────────────────────────────────────────────────────
// Layout — daxil olmuş istifadəçinin bütün səhifələrinin karkası.
// Marşrutlarda valideyn route kimi işlədilir: cari səhifə <Outlet /> yerində çəkilir.
// ─────────────────────────────────────────────────────────────
export default function Layout() {
  const { user, isAdmin } = useAuth()
  // menuOpen — mobil menyu açıqdır? loggingOut — çıxış sorğusu gedir (düymə bloklanır).
  const [menuOpen, setMenuOpen] = useState(false)
  const [logout, { isLoading: loggingOut }] = useLogoutMutation()
  const navigate = useNavigate()
  const location = useLocation()

  // Tasks səhifəsi ilə eyni sorğu — keş paylaşılır, əlavə sorğu getmir
  // RTK Query keşi argumentlərə görə saxlayır: { limit: 100, sort: 'name' } Home və Tasks-da da
  // eynidir, ona görə hamısı bir keş qeydini paylaşır.
  const { data: projectsData } = useGetProjectsQuery({ limit: 100, sort: 'name' })
  // Data gəlməyibsə boş massiv; arxivdəki layihələr menyuda göstərilmir.
  const projects = (projectsData?.projects ?? []).filter((p) => p.status !== 'archived')

  // Hər linkə klikdə çağırılır — keçiddən sonra mobil menyu açıq qalmasın.
  const closeMenu = () => setMenuOpen(false)

  // Mobil menyu: Esc ilə bağlanır, açıq olanda arxadakı səhifə sürüşmür
  // Menyu açılanda Esc dinləyicisi qoşulur və body-yə "modal-open" klassı verilir (CSS-də scroll-u
  // bloklayır). Qaytarılan funksiya (cleanup) menyu bağlananda hər şeyi geri alır.
  useEffect(() => {
    if (!menuOpen) return
    // "a && b()" — a doğrudursa b çağırılır (qısa if).
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.classList.add('modal-open')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('modal-open')
    }
  }, [menuOpen])

  // Çıxış: authApi-dəki clearSession server cavabından asılı olmayaraq lokal sessiyanı təmizləyir,
  // sonra login səhifəsinə keçid. replace: true — "Geri" ilə daxili səhifəyə qayıtmaq olmasın.
  async function handleLogout() {
    await logout()
      .unwrap()
      .catch(() => { }) // server cavab verməsə də lokal çıxış olur
    navigate('/login', { replace: true })
  }

  // 900px-dən genişdə iki sütun (264px menyu + məzmun), dar ekranda bir sütun.
  // min-[900px]: — Tailwind-in ixtiyari breakpoint-i: "ekran eni ≥ 900px olanda".
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] min-[900px]:grid-cols-[264px_minmax(0,1fr)]">
      {/* Mobil üst panel */}
      {/* sticky top-0 — scroll edəndə yuxarıda qalır; backdrop-blur — arxadakı məzmunu bulanıqlaşdırır */}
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

      {/* Mobil menyu açıq olanda arxa fon qaralır; ona klik menyunu bağlayır */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 animate-fade bg-[rgb(8_14_13/45%)] backdrop-blur-[2px] min-[900px]:hidden"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}

      {/* Sol menyu */}
      {/* Telefonda: ekranın solunda "fixed" panel; bağlı olanda sola gizlənir (-translate-x-full), açılanda sürüşüb gəlir. */}
      {/* 900px-dən genişdə: "sticky" sütun, həmişə görünür (min-[900px]:translate-x-0). */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(292px,86vw)] flex-col bg-paper shadow-pop transition-transform duration-200 ease-out min-[900px]:sticky min-[900px]:top-0 min-[900px]:z-auto min-[900px]:h-dvh min-[900px]:w-auto min-[900px]:translate-x-0 min-[900px]:shadow-none ${menuOpen ? 'translate-x-0' : '-translate-x-full'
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
          {/* Əsas naviqasiya */}
          <nav className="grid gap-0.5">
            {NAV.map((item) => (
              // NavLink-in uşağı funksiyadır: { isActive } alır, aktiv bəndin ikonu vurğu rəngində olur.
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

          {/* Üzv olduğunuz aktiv layihələr (ilk 7); "+" — yeni layihə pəncərəsi (?new=1) */}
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

          {/* Yalnız admin görür */}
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
        {/* pb-[max(12px, env(safe-area-inset-bottom))] — iPhone-da aşağıdakı "home" zolağının altında qalmasın */}
        <div className="grid shrink-0 gap-2 border-t border-line p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between pl-2.5">
            <span className="text-[12.5px] font-medium text-ink-3">Tema</span>
            <ThemeSwitch />
          </div>
          {/* Profil linki (avatar, ad, e-poçt) və çıxış düyməsi */}
          <div className="flex items-center gap-1">
            <NavLink
              to="/profile"
              onClick={closeMenu}
              className={({ isActive }) =>
                `flex min-w-0 flex-1 items-center gap-2.5 rounded-control p-1.5 no-underline hover:no-underline ${isActive ? 'bg-surface shadow-card ring-1 ring-line' : 'hover:bg-surface-3'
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

      {/* Məzmun: geniş ekranda yumru künclü, kölgəli "vərəq" */}
      <main className="min-w-0 min-[900px]:py-2 min-[900px]:pr-2">
        <div className="min-h-[calc(100dvh-56px)] bg-surface min-[900px]:min-h-[calc(100dvh-16px)] min-[900px]:rounded-sheet min-[900px]:border min-[900px]:border-line min-[900px]:shadow-card">
          {/* Səhifədə xəta olsa menyu işləməyə davam edir; başqa səhifəyə keçəndə xəta ekranı bağlanır */}
          {/* resetKey={location.pathname} — ünvan dəyişəndə xəta ekranı sıfırlanır; compact — yalnız məzmun hissəsi */}
          <ErrorBoundary resetKey={location.pathname} compact>
            {/* Suspense — lazy səhifənin faylı yüklənərkən PageLoader göstərir */}
            <Suspense fallback={<PageLoader />}>
              {/* Outlet — cari marşrutun səhifəsi (Home, Tasks, ...) burada çəkilir */}
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
    </div>
  )
}