/**
 * pages/Tasks.jsx
 * ------------------------------------------------------------
 * Bütün layihələr üzrə tapşırıqlar siyahısı: filtr, axtarış, sıralama, səhifələmə.
 * Filtrlər URL-də saxlanılır: /tasks?assignee=me&status=todo&overdue=true
 */
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useGetProjectsQuery } from '../api/projectsApi'
import { useGetTasksQuery } from '../api/tasksApi'
import Avatar, { ProjectMark } from '../components/Avatar'
import { DueDate, PriorityBadge, StatusDot } from '../components/Badges'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import { Page, PageHeader, Tabs, Toolbar } from '../components/Page'
import Pagination from '../components/Pagination'
import SearchInput from '../components/SearchInput'
import { SkeletonRows } from '../components/Spinner'
import TaskDetailModal from '../components/TaskDetailModal'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { STATUS_LABEL, TASK_PRIORITIES, TASK_SORTS, TASK_STATUSES } from '../utils/constants'
import { getErrorMessage } from '../utils/errors'
import { describeDue } from '../utils/format'

// Bir səhifədə 20 tapşırıq.
const PAGE_SIZE = 20

// Boş siyahıda nə yazılsın — seçilmiş tabdan asılıdır
const EMPTY_BY_SCOPE = {
  me: {
    icon: 'user',
    title: 'Sizə təyin olunmuş tapşırıq yoxdur',
    text: 'Komandanın bütün tapşırıqlarına baxın və ya layihədə yeni tapşırıq yaradıb özünüzü icraçı seçin.',
  },
  unassigned: {
    icon: 'inbox',
    title: 'İcraçısız tapşırıq yoxdur',
    text: 'Bütün tapşırıqların icraçısı var. Yeni tapşırıqlar layihələrin içində yaradılır.',
  },
  all: {
    icon: 'checklist',
    title: 'Hələ tapşırıq yoxdur',
    text: 'Tapşırıqlar layihələrin içində yaradılır. Layihəni açıb "Tapşırıq əlavə et" düyməsini basın.',
  },
}

// Tablar: kimə təyin olunub (URL-də ?assignee=me | unassigned | all).
const SCOPES = [
  { value: 'me', label: 'Mənə təyin olunanlar', icon: 'user' },
  { value: 'unassigned', label: 'Təyin edilməyənlər', icon: 'inbox' },
  { value: 'all', label: 'Hamısı', icon: 'list' },
]

// Cədvəl klassları — 720px-dən dar ekranda sətirlər kart kimi düzülür
// TH — başlıq xanası, TD — adi xana, TR — sətir.
// max-[720px]: — "ekran ≤ 720px olanda": sətir grid-ə çevrilir, cədvəl başlığı gizlənir.
// [&:hover>td]:bg-surface-2 — sətrin üstünə gələndə bütün xanaları rənglənir.
const TH = 'border-b border-line bg-surface-2 px-4 py-2.5 text-left text-[12.5px] font-medium whitespace-nowrap text-ink-3'
const TD = 'border-b border-line px-4 py-3 align-middle max-[720px]:border-0 max-[720px]:p-0'
const TR =
  'cursor-pointer transition-colors [&:hover>td]:bg-surface-2 [&:last-child>td]:border-b-0 max-[720px]:grid max-[720px]:grid-cols-[minmax(0,1fr)_auto] max-[720px]:gap-x-3 max-[720px]:gap-y-2 max-[720px]:border-b max-[720px]:border-line max-[720px]:px-4 max-[720px]:py-3.5 max-[720px]:last:border-b-0 max-[720px]:hover:bg-surface-2'

// ─────────────────────────────────────────────────────────────
// Tasks — tapşırıqlar siyahısı.
// ─────────────────────────────────────────────────────────────
export default function Tasks() {
  useDocumentTitle('Tapşırıqlar')
  const [params, setParams] = useSearchParams()
  const [openTaskId, setOpenTaskId] = useState(null)

  // getAll — eyni adlı bütün parametrlər: ?status=todo&status=done → ["todo", "done"].
  const statuses = params.getAll('status')
  // Bütün filtrlər URL-dən oxunur, yoxdursa default dəyərlər işləyir.
  const filters = {
    assignee: params.get('assignee') ?? 'me',
    project: params.get('project') ?? '',
    priority: params.get('priority') ?? '',
    overdue: params.get('overdue') === 'true',
    sort: params.get('sort') ?? '-createdAt',
    page: Number(params.get('page')) || 1,
  }

  const [search, setSearch] = useState(params.get('search') ?? '')
  const debouncedSearch = useDebounce(search.trim())

  // Axtarış dəyişəndə (400 ms sonra) URL yenilənir və səhifə 1-ə qayıdır.
  // Dəyişməyibsə prev olduğu kimi qaytarılır — lazımsız URL yeniləməsi olmasın.
  useEffect(() => {
    setParams(
      (prev) => {
        if ((prev.get('search') ?? '') === debouncedSearch) return prev
        const next = new URLSearchParams(prev)
        if (debouncedSearch) next.set('search', debouncedSearch)
        else next.delete('search')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }, [debouncedSearch, setParams])

  // API sorğusu: yalnız dolu filtrlər əlavə olunur. "all" seçilibsə assignee göndərilmir.
  // status massivdir → ?status=todo&status=done (baseApi-dəki paramsSerializer).
  const query = {
    page: filters.page,
    limit: PAGE_SIZE,
    sort: filters.sort,
    ...(filters.assignee !== 'all' && { assignee: filters.assignee }),
    ...(filters.project && { project: filters.project }),
    ...(filters.priority && { priority: filters.priority }),
    ...(statuses.length && { status: statuses }),
    ...(filters.overdue && { overdue: true }),
    ...(debouncedSearch && { search: debouncedSearch }),
  }

  const { data, isLoading, isFetching, isError, error, refetch } = useGetTasksQuery(query)
  // Layihə filtri üçün siyahı (yan menyu ilə eyni sorğu — keşdən gəlir).
  const { data: projectsData } = useGetProjectsQuery({ limit: 100, sort: 'name' })

  // Bir filtri dəyiş. Boş dəyər — parametr silinir. Səhifədən başqa filtr dəyişəndə səhifə sıfırlanır.
  function setParam(key, value) {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value === '' || value === null || value === false) next.delete(key)
      else next.set(key, String(value))
      if (key !== 'page') next.delete('page')
      return next
    })
  }

  // Status çipini aç/bağla: siyahıda varsa çıxar, yoxdursa əlavə et.
  function toggleStatus(value) {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      const current = next.getAll('status')
      next.delete('status')
      const updated = current.includes(value) ? current.filter((s) => s !== value) : [...current, value]
      updated.forEach((s) => next.append('status', s))
      next.delete('page')
      return next
    })
  }

  // Görünüş (kimə təyin olunub) saxlanılır, qalan filtrlər təmizlənir
  function clearFilters() {
    setSearch('')
    setParams({ assignee: filters.assignee })
  }

  const tasks = data?.tasks ?? []
  // Filtr varmı? (assignee tabı filtr sayılmır.)
  const hasFilters = Boolean(
    statuses.length || filters.priority || filters.overdue || filters.project || debouncedSearch,
  )

  return (
    <Page>
      <PageHeader title="Tapşırıqlar" subtitle="Bütün layihələrinizdəki tapşırıqlar bir siyahıda." />

      {/* Tablar: Mənə təyin olunanlar / Təyin edilməyənlər / Hamısı */}
      <Tabs label="Kimə təyin olunub" items={SCOPES} value={filters.assignee} onChange={(v) => setParam('assignee', v)} />

      <div className="grid gap-3">
        <Toolbar>
          <SearchInput value={search} onChange={setSearch} placeholder="Başlığa görə axtar" label="Tapşırıq axtar" />
          <select
            className="w-auto min-w-42.5 max-sm:flex-1"
            value={filters.project}
            onChange={(e) => setParam('project', e.target.value)}
            aria-label="Layihə"
          >
            <option value="">Bütün layihələr</option>
            {(projectsData?.projects ?? []).map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            className="w-auto min-w-40 max-sm:flex-1"
            value={filters.priority}
            onChange={(e) => setParam('priority', e.target.value)}
            aria-label="Prioritet"
          >
            <option value="">Bütün prioritetlər</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          {/* Boş yer: sıralamanı sağa itələyir (yalnız geniş ekranda) */}
          <span className="flex-1 max-lg:hidden" />
          <label className="flex items-center gap-2 text-[13px] text-ink-3 max-sm:w-full">
            <Icon name="filter" size={15} />
            {/* Telefonda "Sırala:" yazısı gizlidir (sr-only), sm-dən genişdə görünür */}
            <span className="sr-only sm:not-sr-only">Sırala:</span>
            <select
              className="w-auto min-w-42.5 max-sm:flex-1"
              value={filters.sort}
              onChange={(e) => setParam('sort', e.target.value)}
              aria-label="Sıralama"
            >
              {TASK_SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </Toolbar>

        {/* Status çipləri (bir neçəsini birlikdə seçmək olar) və "Gecikənlər" */}
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Status filtri">
          {TASK_STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              className="chip"
              aria-pressed={statuses.includes(s.value)}
              onClick={() => toggleStatus(s.value)}
            >
              <StatusDot status={s.value} />
              {s.label}
            </button>
          ))}
          {/* Şaquli ayırıcı */}
          <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
          {/* aria-pressed:bg-danger — düymə basılı olanda (aria-pressed="true") fon qırmızı olur */}
          <button
            type="button"
            className="chip aria-pressed:bg-danger aria-pressed:text-white dark:aria-pressed:text-[#2a0907]"
            aria-pressed={filters.overdue}
            onClick={() => setParam('overdue', !filters.overdue)}
          >
            <Icon name="clock" size={14} /> Gecikənlər
          </button>
          {hasFilters && (
            <button type="button" className="btn btn-quiet btn-sm ml-1" onClick={clearFilters}>
              <Icon name="x" size={14} /> Filtrləri təmizlə
            </button>
          )}
        </div>
      </div>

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

      {isLoading && (
        <div className="overflow-hidden rounded-panel border border-line">
          <SkeletonRows rows={8} />
        </div>
      )}

      {/* Boş vəziyyət: filtr varsa — "uyğun tapşırıq yoxdur", yoxsa seçilmiş taba görə mesaj */}
      {!isLoading && !isError && tasks.length === 0 && (
        <div className="rounded-panel border border-dashed border-line-strong">
          {hasFilters ? (
            <EmptyState
              icon="search"
              title="Filtrlərə uyğun tapşırıq yoxdur"
              text="Filtrlərin bir qismini söndürün və ya axtarışı dəyişin."
              action={
                <button type="button" className="btn btn-ghost" onClick={clearFilters}>
                  <Icon name="x" size={15} /> Filtrləri təmizlə
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={EMPTY_BY_SCOPE[filters.assignee]?.icon ?? 'checklist'}
              title={EMPTY_BY_SCOPE[filters.assignee]?.title ?? 'Hələ tapşırıq yoxdur'}
              text={EMPTY_BY_SCOPE[filters.assignee]?.text}
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {filters.assignee !== 'all' && (
                    <button type="button" className="btn btn-ghost" onClick={() => setParam('assignee', 'all')}>
                      <Icon name="list" size={15} /> Bütün tapşırıqlar
                    </button>
                  )}
                  <Link to="/projects" className="btn btn-primary">
                    <Icon name="folder" size={15} /> Layihələrə keç
                  </Link>
                </div>
              }
            />
          )}
        </div>
      )}

      {tasks.length > 0 && (
        <div
          className={`overflow-x-auto rounded-panel border border-line transition-opacity ${isFetching ? 'opacity-60' : ''}`}
        >
          {/* Dar ekranda başlıq (thead) gizlənir, sətirlər kart kimi düzülür */}
          <table className="w-full border-collapse text-[14px]">
            <thead className="max-[720px]:hidden">
              <tr>
                <th className={TH}>Tapşırıq</th>
                <th className={TH}>Status</th>
                <th className={TH}>Prioritet</th>
                <th className={TH}>Son tarix</th>
                <th className={TH}>İcraçı</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                // due — son tarix mətni və rəngi; done — tamamlanmış tapşırığın başlığı solğun göstərilir.
                const due = describeDue(t.dueDate, t.status)
                const done = t.status === 'done'
                return (
                  // Bütün sətir kliklənir. İçəridəki düymə isə klaviatura ilə açmaq üçündür (sətir özü fokuslanmır).
                  <tr key={t._id} className={TR} onClick={() => setOpenTaskId(t._id)}>
                    <td className={`${TD} max-[720px]:col-span-2`}>
                      <div className="grid min-w-60 gap-0.5 max-[720px]:min-w-0">
                        <button
                          type="button"
                          className={`text-left font-medium wrap-anywhere ${done ? 'text-ink-2' : ''}`}
                          onClick={(e) => {
                            // Klik sətrə də "qalxmasın" — pəncərə iki dəfə açılmasın.
                            e.stopPropagation()
                            setOpenTaskId(t._id)
                          }}
                        >
                          {t.title}
                        </button>
                        <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-ink-2">
                          <ProjectMark name={t.project?.name} size={16} />
                          <span className="truncate">{t.project?.name}</span>
                        </span>
                      </div>
                    </td>
                    <td className={TD}>
                      <span className="inline-flex items-center gap-2 whitespace-nowrap text-[13.5px]">
                        <StatusDot status={t.status} />
                        {STATUS_LABEL[t.status] ?? t.status}
                      </span>
                    </td>
                    <td className={`${TD} max-[720px]:justify-self-end`}>
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className={TD}>
                      {due ? <DueDate due={due} /> : <span className="text-ink-3 max-[720px]:hidden">—</span>}
                    </td>
                    <td className={`${TD} max-[720px]:justify-self-end`}>
                      {t.assignee ? (
                        <span className="inline-flex min-w-0 items-center gap-2 text-[13.5px]">
                          <Avatar name={t.assignee.name} size={22} />
                          <span className="truncate max-[720px]:hidden">{t.assignee.name}</span>
                        </span>
                      ) : (
                        <span className="text-[13px] text-ink-3">Təyin edilməyib</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination meta={data?.meta} onChange={(p) => setParam('page', p)} disabled={isFetching} />

      <TaskDetailModal taskId={openTaskId} onClose={() => setOpenTaskId(null)} />
    </Page>
  )
}