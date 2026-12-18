/**
 * pages/Projects.jsx — layihələr siyahısı
 * Filtrlər URL-də saxlanılır (?search=&status=&page=) — səhifəni yeniləsəniz
 * və ya linki paylaşsanız, eyni görünüş açılır.
 */
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useGetProjectsQuery } from '../api/projectsApi'
import Avatar, { ProjectMark } from '../components/Avatar'
import { RoleBadge } from '../components/Badges'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import { Page, PageHeader, Toolbar } from '../components/Page'
import Pagination from '../components/Pagination'
import ProjectFormModal from '../components/ProjectFormModal'
import SearchInput from '../components/SearchInput'
import Segmented from '../components/Segmented'
import { SkeletonCards } from '../components/Spinner'
import { useAuth } from '../hooks/useAuth'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { PROJECT_STATUSES } from '../utils/constants'
import { getErrorMessage } from '../utils/errors'
import { formatDate } from '../utils/format'

// Bir səhifədə 12 layihə (2, 3 və 4 sütunlu şəbəkəyə bərabər bölünür).
const PAGE_SIZE = 12

// "bu gün", "dünən", "5 gün əvvəl"; 30 gündən çox — tarixin özü.
function timeAgo(date) {
  const days = Math.floor((Date.now() - new Date(date)) / 864e5)
  if (days < 1) return 'bu gün'
  if (days === 1) return 'dünən'
  if (days < 30) return `${days} gün əvvəl`
  return formatDate(date)
}

// ProjectCard — layihə kartı. Kartın hamısı bir linkdir: istənilən yerinə klik layihəni açır.
function ProjectCard({ project: p, currentUserId }) {
  // Sahib sizsinizsə, adınızı hər kartda təkrarlamırıq — "Sahib" nişanı bunu deyir
  // Boolean(currentUserId) — istifadəçi yoxdursa undefined === undefined "true" verməsin deyə.
  const ownedByMe = Boolean(currentUserId) && p.owner?._id === currentUserId

  return (
    // grid-rows-[auto_1fr_auto] — başlıq, təsvir (boş yeri tutur), alt sətir: alt sətirlər eyni xəttə düşür.
    <Link
      to={`/projects/${p._id}`}
      className="group grid min-h-44 grid-rows-[auto_1fr_auto] gap-3 rounded-panel border border-line bg-surface p-4 text-ink no-underline transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:no-underline hover:shadow-raise"
    >
      <div className="flex items-start gap-3">
        <ProjectMark name={p.name} size={36} />
        <h3 className="min-w-0 flex-1 pt-1.5 font-sans text-[15.5px] leading-snug font-semibold wrap-anywhere">
          {p.name}
        </h3>
        {p.myRole && <RoleBadge role={p.myRole} />}
      </div>
      <p className="line-clamp-2 self-start text-[14px] text-ink-2">
        {p.description || <span className="text-ink-3">Təsvir əlavə edilməyib</span>}
      </p>
      <div className="flex min-h-9 items-center gap-3 border-t border-line pt-3 text-[13px] text-ink-2">
        {/* Sahib sizsinizsə — yalnız üzv sayı; yoxsa sahibin adı və üzv sayı */}
        {ownedByMe ? (
          <span className="inline-flex min-w-0 flex-1 items-center gap-1.5" title="Üzvlərin sayı">
            <Icon name="users" size={14} />
            {p.memberCount > 1 ? `${p.memberCount} üzv` : 'Yalnız siz'}
          </span>
        ) : (
          <>
            <span className="inline-flex min-w-0 flex-1 items-center gap-2" title="Layihənin sahibi">
              <Avatar name={p.owner?.name} size={22} />
              <span className="truncate">{p.owner?.name}</span>
            </span>
            <span className="inline-flex items-center gap-1" title="Üzvlərin sayı">
              <Icon name="users" size={14} /> {p.memberCount}
            </span>
          </>
        )}
        <span className="text-ink-3" title={`Son dəyişiklik: ${formatDate(p.updatedAt)}`}>
          {timeAgo(p.updatedAt)}
        </span>
      </div>
    </Link>
  )
}

// ─────────────────────────────────────────────────────────────
// Projects — layihələr siyahısı.
// ─────────────────────────────────────────────────────────────
export default function Projects() {
  useDocumentTitle('Layihələr')
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  // Filtrlər URL-dən oxunur. Number(...) || 1 — page yoxdursa və ya rəqəm deyilsə 1.
  const status = searchParams.get('status') ?? 'active'
  const page = Number(searchParams.get('page')) || 1
  // search — input-un dərhal dəyəri; debouncedSearch — 400 ms sonrakı dəyər (sorğu və URL üçün).
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const debouncedSearch = useDebounce(search.trim())
  // ?new=1 — "Yeni layihə" pəncərəsi açıq gəlsin (ana səhifədən və yan menyudakı "+" düyməsindən)
  const wantsNew = searchParams.get('new') === '1'
  const [createOpenState, setCreateOpen] = useState(false)
  // Pəncərə ya düymə ilə (state), ya da URL-dəki ?new=1 ilə açılır.
  const createOpen = createOpenState || wantsNew

  // Bağlayanda ?new=1 URL-dən silinir, yoxsa pəncərə yenidən açılardı.
  // replace: true — brauzer tarixçəsinə yeni qeyd əlavə olunmur.
  function closeCreate() {
    setCreateOpen(false)
    if (wantsNew) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.delete('new')
          return next
        },
        { replace: true },
      )
    }
  }

  // Axtarış dəyişəndə URL-i yenilə və 1-ci səhifəyə qayıt
  // setSearchParams funksiya da qəbul edir: əvvəlki parametrlərdən yenisi düzəldilir, digər filtrlər itmir.
  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (debouncedSearch) next.set('search', debouncedSearch)
        else next.delete('search')
        // Axtarış həqiqətən dəyişibsə 1-ci səhifəyə qayıdılır (yoxsa 5-ci səhifədə nəticə olmaya bilər).
        if ((prev.get('search') ?? '') !== debouncedSearch) next.delete('page')
        return next
      },
      { replace: true },
    )
  }, [debouncedSearch, setSearchParams])

  // search boşdursa undefined — baseApi-dəki paramsSerializer onu URL-ə yazmır.
  const { data, isLoading, isFetching, isError, error, refetch } = useGetProjectsQuery({
    page,
    limit: PAGE_SIZE,
    status,
    search: debouncedSearch || undefined,
  })

  // Bir URL parametrini dəyiş. Səhifədən başqa hər filtr dəyişəndə səhifə sıfırlanır.
  function updateParam(key, value) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(key, value)
      else next.delete(key)
      if (key !== 'page') next.delete('page')
      return next
    })
  }

  const projects = data?.projects ?? []
  // Siyahının sonunda "Yeni layihə" kartı: aktiv tabda, axtarış yoxdursa və son səhifədəyiksə.
  const showCreateCard = status === 'active' && !debouncedSearch && projects.length > 0 && !data?.meta?.hasNextPage

  return (
    <Page>
      <PageHeader
        title="Layihələr"
        subtitle="Üzv olduğunuz layihələr. Yeni layihə yaradıb komandanızı dəvət edə bilərsiniz."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Icon name="plus" size={16} /> Yeni layihə
          </button>
        }
      />

      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Layihə adı ilə axtar" />
        <span className="flex-1 max-sm:hidden" />
        <Segmented
          label="Layihə statusu"
          options={PROJECT_STATUSES}
          value={status}
          onChange={(value) => updateParam('status', value)}
        />
      </Toolbar>

      {/* İlk yükləmə — kart skeletləri */}
      {isLoading && <SkeletonCards />}

      {isError && (
        <div className="alert alert-error">
          <Icon name="alert" size={17} className="mt-px" />
          <span>
            {getErrorMessage(error)}{' '}
            <button type="button" className="link-btn" onClick={refetch}>
              Yenidən cəhd et
            </button>
          </span>
        </div>
      )}

      {/* Boş vəziyyət: axtarış nəticəsiz, arxiv boş və ya heç layihə yoxdur — hər birinin öz mesajı */}
      {!isLoading && !isError && projects.length === 0 && (
        <div className="rounded-panel border border-dashed border-line-strong">
          <EmptyState
            icon={debouncedSearch ? 'search' : status === 'archived' ? 'archive' : 'folder'}
            title={
              debouncedSearch
                ? `"${debouncedSearch}" adlı layihə tapılmadı`
                : status === 'archived'
                  ? 'Arxivdə layihə yoxdur'
                  : 'Hələ layihəniz yoxdur'
            }
            text={
              debouncedSearch
                ? 'Adı başqa cür yazmağa çalışın və ya arxivdəki layihələrə baxın.'
                : status === 'archived'
                  ? 'Bitmiş layihəni arxivləsəniz, burada görünəcək.'
                  : 'Layihə yaradın, tapşırıqlar əlavə edin və komandanızı dəvət edin.'
            }
            action={
              !debouncedSearch &&
              status === 'active' && (
                <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                  <Icon name="plus" size={16} /> Layihə yarat
                </button>
              )
            }
          />
        </div>
      )}

      {/* auto-fill + minmax(300px, 1fr) — sütun sayı ekran eninə görə özü dəyişir. Yenilənərkən solğunlaşır. */}
      {projects.length > 0 && (
        <div
          className={`grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-3 transition-opacity ${isFetching && !isLoading ? 'opacity-60' : ''
            }`}
        >
          {projects.map((p) => (
            <ProjectCard key={p._id} project={p} currentUserId={user?._id} />
          ))}
          {showCreateCard && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="grid min-h-44 place-items-center content-center gap-2 rounded-panel border border-dashed border-line-strong text-[14px] font-medium text-ink-2 transition-colors hover:border-ink-3 hover:bg-surface-2 hover:text-ink"
            >
              <span className="grid size-9 place-items-center rounded-full bg-surface-3">
                <Icon name="plus" size={18} />
              </span>
              Yeni layihə
            </button>
          )}
        </div>
      )}

      {/* Səhifələmə; meta yoxdursa və ya bir səhifədirsə heç nə çəkmir */}
      <Pagination meta={data?.meta} onChange={(p) => updateParam('page', String(p))} disabled={isFetching} />

      {/* Layihə yaradılandan sonra onun səhifəsinə keçid */}
      <ProjectFormModal
        open={createOpen}
        onClose={closeCreate}
        onSaved={(project) => navigate(`/projects/${project._id}`)}
      />
    </Page>
  )
}