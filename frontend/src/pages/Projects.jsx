/**
 * pages/Projects.jsx — layihələr siyahısı
 * Filtrlər URL-də saxlanılır (?search=&status=&page=) — səhifəni yeniləsəniz
 * və ya linki paylaşsanız, eyni görünüş açılır.
 */
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useGetProjectsQuery } from '../api/projectsApi'
import Avatar from '../components/Avatar'
import { RoleBadge } from '../components/Badges'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import { Page, PageHeader, Toolbar } from '../components/Page'
import Pagination from '../components/Pagination'
import ProjectFormModal from '../components/ProjectFormModal'
import SearchInput from '../components/SearchInput'
import Segmented from '../components/Segmented'
import { PageLoader } from '../components/Spinner'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { PROJECT_STATUSES } from '../utils/constants'
import { getErrorMessage } from '../utils/errors'
import { formatDate } from '../utils/format'

const PAGE_SIZE = 12

export default function Projects() {
  useDocumentTitle('Layihələr')
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const status = searchParams.get('status') ?? 'active'
  const page = Number(searchParams.get('page')) || 1
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const debouncedSearch = useDebounce(search.trim())
  const [createOpen, setCreateOpen] = useState(searchParams.get('new') === '1')

  // Axtarış dəyişəndə URL-i yenilə və 1-ci səhifəyə qayıt
  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (debouncedSearch) next.set('search', debouncedSearch)
        else next.delete('search')
        if ((prev.get('search') ?? '') !== debouncedSearch) next.delete('page')
        next.delete('new')
        return next
      },
      { replace: true },
    )
  }, [debouncedSearch, setSearchParams])

  const { data, isLoading, isFetching, isError, error, refetch } = useGetProjectsQuery({
    page,
    limit: PAGE_SIZE,
    status,
    search: debouncedSearch || undefined,
  })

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

  return (
    <Page>
      <PageHeader
        title="Layihələr"
        subtitle="Üzv olduğunuz bütün layihələr."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Icon name="plus" size={16} /> Yeni layihə
          </button>
        }
      />

      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Layihə axtar…" />
        <Segmented
          label="Status"
          options={PROJECT_STATUSES}
          value={status}
          onChange={(value) => updateParam('status', value)}
        />
      </Toolbar>

      {isLoading && <PageLoader />}

      {isError && (
        <div className="alert alert-error">
          {getErrorMessage(error)}{' '}
          <button type="button" className="link-btn" onClick={refetch}>
            Yenidən cəhd et
          </button>
        </div>
      )}

      {!isLoading && !isError && projects.length === 0 && (
        <EmptyState
          icon="folder"
          title={
            debouncedSearch
              ? 'Heç nə tapılmadı'
              : status === 'archived'
                ? 'Arxivdə layihə yoxdur'
                : 'Hələ layihə yoxdur'
          }
          text={debouncedSearch ? 'Başqa açar söz yoxlayın.' : 'Yeni layihə yaradıb komandanızı dəvət edin.'}
          action={
            !debouncedSearch &&
            status === 'active' && (
              <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                <Icon name="plus" size={16} /> Layihə yarat
              </button>
            )
          }
        />
      )}

      <div
        className={`grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-3.5 transition-opacity ${
          isFetching && !isLoading ? 'opacity-60' : ''
        }`}
      >
        {projects.map((p) => (
          <Link
            key={p._id}
            to={`/projects/${p._id}`}
            className="grid min-h-40 grid-rows-[auto_1fr_auto] gap-2.5 rounded-[10px] border border-line bg-surface p-[18px] text-ink no-underline shadow-card transition hover:-translate-y-px hover:border-accent hover:no-underline"
          >
            <div className="flex items-start justify-between gap-2.5">
              <h3 className="text-base font-semibold wrap-anywhere">{p.name}</h3>
              {p.myRole && <RoleBadge role={p.myRole} />}
            </div>
            <p className="line-clamp-3 text-sm text-ink-2">
              {p.description || <span className="text-ink-3">Təsvir yoxdur</span>}
            </p>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-line pt-2.5 text-[13.5px]">
              <span className="inline-flex min-w-0 flex-1 items-center gap-2 text-ink-2">
                <Avatar name={p.owner?.name} size={22} />
                {p.owner?.name}
              </span>
              <span className="inline-flex items-center gap-1 text-[13px] text-ink-2">
                <Icon name="users" size={14} /> {p.memberCount}
              </span>
              <span className="text-[13px] text-ink-2">{formatDate(p.updatedAt)}</span>
            </div>
          </Link>
        ))}
      </div>

      <Pagination meta={data?.meta} onChange={(p) => updateParam('page', String(p))} disabled={isFetching} />

      <ProjectFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={(project) => navigate(`/projects/${project._id}`)}
      />
    </Page>
  )
}