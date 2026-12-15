/**
 * pages/Tasks.jsx
 * ------------------------------------------------------------
 * Bütün layihələr üzrə tapşırıqlar siyahısı: filtr, axtarış, sıralama, səhifələmə.
 * Filtrlər URL-də saxlanılır: /tasks?assignee=me&status=todo&overdue=true
 */
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useGetProjectsQuery } from '../api/projectsApi'
import { useGetTasksQuery } from '../api/tasksApi'
import Avatar from '../components/Avatar'
import { DueDate, PriorityBadge, StatusBadge } from '../components/Badges'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import { Page, PageHeader, Toolbar } from '../components/Page'
import Pagination from '../components/Pagination'
import SearchInput from '../components/SearchInput'
import { PageLoader } from '../components/Spinner'
import TaskDetailModal from '../components/TaskDetailModal'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { TASK_PRIORITIES, TASK_SORTS, TASK_STATUSES } from '../utils/constants'
import { getErrorMessage } from '../utils/errors'
import { describeDue } from '../utils/format'

const PAGE_SIZE = 20

// Cədvəl klassları — 700px-dən dar ekranda sətirlər kart kimi düzülür
const TH =
  'border-b border-line bg-surface-2 px-3.5 py-[11px] text-left text-[12.5px] font-semibold whitespace-nowrap text-ink-2'
const TD = 'border-b border-line px-3.5 py-[11px] align-middle max-[700px]:border-0 max-[700px]:p-0'
const TR =
  'cursor-pointer [&:hover>td]:bg-surface-2 [&:last-child>td]:border-b-0 max-[700px]:grid max-[700px]:grid-cols-2 max-[700px]:gap-2 max-[700px]:border-b max-[700px]:border-line max-[700px]:px-3.5 max-[700px]:py-3'

const selectClass = 'w-auto min-w-[150px]'

function chipClass(active, danger) {
  if (!active) return 'chip'
  return danger ? 'chip border-danger bg-danger-soft text-danger' : 'chip border-accent bg-accent-soft text-accent'
}

export default function Tasks() {
  useDocumentTitle('Tapşırıqlar')
  const [params, setParams] = useSearchParams()
  const [openTaskId, setOpenTaskId] = useState(null)

  const statuses = params.getAll('status')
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
  const { data: projectsData } = useGetProjectsQuery({ limit: 100, sort: 'name' })

  function setParam(key, value) {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value === '' || value === null || value === false) next.delete(key)
      else next.set(key, String(value))
      if (key !== 'page') next.delete('page')
      return next
    })
  }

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

  function clearFilters() {
    setSearch('')
    setParams({ assignee: 'all' })
  }

  const tasks = data?.tasks ?? []
  const hasFilters =
    statuses.length ||
    filters.priority ||
    filters.overdue ||
    filters.project ||
    debouncedSearch ||
    filters.assignee !== 'all'

  return (
    <Page>
      <PageHeader title="Tapşırıqlar" subtitle="Bütün layihələrinizdəki tapşırıqlar bir yerdə." />

      <div className="panel grid gap-3.5 p-4">
        <Toolbar>
          <SearchInput value={search} onChange={setSearch} placeholder="Başlığa görə axtar…" label="Tapşırıq axtar" />

          <select
            className={selectClass}
            value={filters.assignee}
            onChange={(e) => setParam('assignee', e.target.value)}
            aria-label="İcraçı"
          >
            <option value="me">Mənə təyin olunanlar</option>
            <option value="unassigned">Təyin edilməyənlər</option>
            <option value="all">Hamısı</option>
          </select>

          <select
            className={selectClass}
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
            className={selectClass}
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

          <select
            className={selectClass}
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
        </Toolbar>

        <div className="flex flex-wrap items-center gap-2">
          {TASK_STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              className={chipClass(statuses.includes(s.value))}
              aria-pressed={statuses.includes(s.value)}
              onClick={() => toggleStatus(s.value)}
            >
              {s.label}
            </button>
          ))}
          <button
            type="button"
            className={chipClass(filters.overdue, true)}
            aria-pressed={filters.overdue}
            onClick={() => setParam('overdue', !filters.overdue)}
          >
            <Icon name="clock" size={14} /> Gecikənlər
          </button>
          {hasFilters ? (
            <button type="button" className="link-btn ml-1" onClick={clearFilters}>
              Filtrləri təmizlə
            </button>
          ) : null}
        </div>
      </div>

      {isLoading && <PageLoader />}

      {isError && (
        <div className="alert alert-error">
          {getErrorMessage(error)}{' '}
          <button type="button" className="link-btn" onClick={refetch}>
            Yenidən cəhd et
          </button>
        </div>
      )}

      {!isLoading && !isError && tasks.length === 0 && (
        <EmptyState
          icon="checklist"
          title="Tapşırıq tapılmadı"
          text={hasFilters ? 'Filtrləri dəyişib yenidən yoxlayın.' : 'Layihə səhifəsindən yeni tapşırıq yaradın.'}
        />
      )}

      {tasks.length > 0 && (
        <div
          className={`overflow-x-auto rounded-[10px] border border-line bg-surface shadow-card transition-opacity ${
            isFetching ? 'opacity-60' : ''
          }`}
        >
          <table className="w-full border-collapse text-sm">
            <thead className="max-[700px]:hidden">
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
                const due = describeDue(t.dueDate, t.status)
                return (
                  <tr key={t._id} className={TR} onClick={() => setOpenTaskId(t._id)}>
                    <td className={`${TD} max-[700px]:col-span-2`}>
                      <div className="grid min-w-[220px] max-[700px]:min-w-0">
                        <button type="button" className="text-left font-medium" onClick={() => setOpenTaskId(t._id)}>
                          {t.title}
                        </button>
                        <span className="text-[13px] text-ink-2">{t.project?.name}</span>
                      </div>
                    </td>
                    <td className={TD}>
                      <StatusBadge status={t.status} />
                    </td>
                    <td className={TD}>
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className={TD}>{due ? <DueDate due={due} /> : <span className="text-ink-3">—</span>}</td>
                    <td className={TD}>
                      {t.assignee ? (
                        <span className="inline-flex min-w-0 items-center gap-2">
                          <Avatar name={t.assignee.name} size={22} />
                          {t.assignee.name}
                        </span>
                      ) : (
                        <span className="text-ink-3">—</span>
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