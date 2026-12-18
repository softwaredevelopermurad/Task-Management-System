/**
 * pages/ProjectDetail.jsx
 * ------------------------------------------------------------
 * Layihə səhifəsi: başlıq + axın zolağı, Kanban lövhəsi (filtrlərlə),
 * üzvlər. Nadir istifadə olunan əməliyyatlar (redaktə, arxiv, silmə)
 * "⋯" menyusundadır — əsas düymə yalnız "Tapşırıq əlavə et"dir.
 */
// useId — unikal id (aria-controls üçün); useRef — DOM elementinə istinad (fokus idarəsi üçün).
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import {
  useDeleteProjectMutation,
  useGetProjectQuery,
  useGetProjectStatsQuery,
  useUpdateProjectMutation,
} from '../api/projectsApi'
import { useGetTasksQuery, useUpdateTaskMutation } from '../api/tasksApi'
import Avatar, { ProjectMark } from '../components/Avatar'
import { FlowBar, ProgressBar, RoleBadge } from '../components/Badges'
import ConfirmDialog from '../components/ConfirmDialog'
import Icon from '../components/Icon'
import KanbanBoard from '../components/KanbanBoard'
import MembersPanel from '../components/MembersPanel'
import { Page, PageHeader, Tabs, Toolbar } from '../components/Page'
import ProjectFormModal from '../components/ProjectFormModal'
import SearchInput from '../components/SearchInput'
import { Skeleton } from '../components/Spinner'
import TaskCreateModal from '../components/TaskCreateModal'
import TaskDetailModal from '../components/TaskDetailModal'
import { useAuth } from '../hooks/useAuth'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../hooks/useToast'
import { BOARD_LIMIT, MANAGE_ROLES, TASK_PRIORITIES } from '../utils/constants'
import { getErrorMessage } from '../utils/errors'

/** "⋯" əməliyyatlar menyusu. Klaviatura: ↑ ↓ gəzir, Esc bağlayır və fokusu düyməyə qaytarır */
function Menu({ label, items, icon = 'more', align = 'right', buttonClassName = 'btn btn-ghost px-2.5' }) {
  // open — menyu açıqdır? rootRef — bütün menyu bloku; buttonRef — "⋯" düyməsi (fokusu qaytarmaq üçün).
  // visible — false/null olan bəndlər çıxarılır (şərtlə əlavə olunan bəndlər üçün).
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const menuId = useId()
  const visible = items.filter(Boolean)

  // Menyu açıq olanda: kənara klik menyunu bağlayır, ilk aktiv bəndə fokus verilir.
  // pointerdown — siçan, toxunuş və qələmi birlikdə əhatə edir.
  useEffect(() => {
    if (!open) return
    const onPointer = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    // Açılan kimi ilk bəndə fokus — klaviatura ilə dərhal gəzmək olsun.
    rootRef.current?.querySelector('[role="menuitem"]:not(:disabled)')?.focus()
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  // Klaviatura: Esc — bağla, ↑ ↓ — bəndlər arasında gəz, Tab — menyudan çıx.
  function onKeyDown(e) {
    if (!open) return
    const nodes = [...rootRef.current.querySelectorAll('[role="menuitem"]:not(:disabled)')]
    // index — hazırda fokusda olan bənd (-1 — heç biri).
    const index = nodes.indexOf(document.activeElement)
    if (e.key === 'Escape') {
      // Esc: menyu bağlanır, fokus "⋯" düyməsinə qayıdır. stopPropagation — Esc Modal-a çatmasın.
      e.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      // "% nodes.length" — sonuncudan sonra yenidən birinciyə keçir (dövrə).
      nodes[(index + 1) % nodes.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      // "+ nodes.length" — mənfi indeks alınmasın: birincidən yuxarı → sonuncuya.
      nodes[(index - 1 + nodes.length) % nodes.length]?.focus()
    } else if (e.key === 'Tab') {
      // Tab — fokus menyudan çıxır, menyu bağlanır.
      setOpen(false)
    }
  }

  return (
    // onKeyDown konteynerdədir: həm düymədə, həm bəndlərdə basılan düymələr buraya "qalxır" (event bubbling).
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      {/* aria-haspopup, aria-expanded, aria-controls — ekran oxuyucuya bunun menyu düyməsi olduğunu və vəziyyətini bildirir */}
      <button
        ref={buttonRef}
        type="button"
        className={buttonClassName}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={label}
        title={label}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name={icon} size={18} />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          className={`absolute top-[calc(100%+6px)] z-30 grid min-w-50 animate-pop gap-px rounded-card border border-line bg-surface p-1 shadow-pop ${align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
            }`}
        >
          {/* divider: true — ayırıcı xətt; qalanları menyu bəndləri */}
          {visible.map((item, i) =>
            item.divider ? (
              <span key={`d${i}`} className="my-1 h-px bg-line" role="separator" />
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                className={`flex min-h-9 items-center gap-2.5 rounded-md px-2.5 text-left text-[14px] outline-none disabled:opacity-45 ${item.danger
                    ? 'text-danger hover:bg-danger-soft focus-visible:bg-danger-soft'
                    : 'text-ink hover:bg-surface-3 focus-visible:bg-surface-3'
                  }`}
                onClick={() => {
                  // Əvvəl menyu bağlanır, sonra bəndin əməliyyatı (onSelect) çağırılır.
                  setOpen(false)
                  item.onSelect?.()
                }}
              >
                {item.icon && <Icon name={item.icon} size={16} className={item.danger ? '' : 'text-ink-2'} />}
                {item.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}

// StatsStrip — layihə statistikası. Ayrı sorğudur (getProjectStats): tapşırıq dəyişəndə yalnız bu yenilənir.
function StatsStrip({ projectId }) {
  const { data } = useGetProjectStatsQuery(projectId)
  // Data hələ yoxdursa — skelet.
  if (!data) return <Skeleton className="h-19 w-full rounded-panel" />

  const items = [
    { label: 'Tapşırıq', value: data.total },
    { label: 'Tamamlanıb', value: `${data.completionRate}%` },
    { label: 'Gecikən', value: data.overdue, danger: data.overdue > 0 },
  ]

  return (
    <div className="grid items-center gap-x-8 gap-y-4 rounded-panel bg-surface-2 px-5 py-4 md:grid-cols-[auto_minmax(0,1fr)]">
      <dl className="m-0 flex gap-8">
        {items.map((item) => (
          <div key={item.label} className="grid gap-0.5">
            <dt className="text-[12.5px] text-ink-3">{item.label}</dt>
            <dd
              className={`m-0 font-display text-[22px] leading-tight font-bold tracking-[-0.02em] tabular-nums ${item.danger ? 'text-danger' : ''
                }`}
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
      {/* byStatus varsa — mərhələlər üzrə bölgü, yoxdursa — sadə progress */}
      {data.byStatus ? (
        <FlowBar counts={data.byStatus} height={10} label="Layihənin mərhələlər üzrə bölgüsü" />
      ) : (
        <ProgressBar percent={data.completionRate} label={`${data.completionRate}% tamamlanıb`} />
      )}
    </div>
  )
}

// MemberStack — ilk 4 üzvün avatarı üst-üstə (-space-x-1.5) + ümumi say. Klik — Üzvlər bölməsini açır.
function MemberStack({ members, onClick }) {
  const shown = members.slice(0, 4)
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full py-0.5 pr-2 text-[13px] text-ink-2 hover:text-ink"
      title="Üzvlərə bax"
    >
      <span className="flex -space-x-1.5">
        {shown.map((m) => (
          <Avatar key={m.user._id} name={m.user.name} size={24} ring />
        ))}
      </span>
      {members.length} üzv
    </button>
  )
}

// Yüklənərkən səhifənin skeleti.
function DetailSkeleton() {
  return (
    <Page width="wide">
      <Skeleton className="h-4 w-40" />
      <div className="flex items-center gap-3.5">
        <Skeleton className="size-11 rounded-xl" />
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-7 w-72" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>
      <Skeleton className="h-19 w-full rounded-panel" />
      <div className="grid gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-80 rounded-panel" />
        ))}
      </div>
    </Page>
  )
}

// ─────────────────────────────────────────────────────────────
// ProjectDetail — layihə səhifəsi.
// ─────────────────────────────────────────────────────────────
export default function ProjectDetail() {
  // useParams — ünvandakı parametr: /projects/:projectId.
  const { projectId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const { data, isLoading, isError, error } = useGetProjectQuery(projectId)
  // myRole — cari istifadəçinin bu layihədəki rolu.
  const project = data?.project
  const myRole = data?.myRole
  useDocumentTitle(project?.name ?? 'Layihə')

  // Lövhə filtrləri
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('')
  const [onlyMine, setOnlyMine] = useState(false)
  // Axtarış 400 ms gecikmə ilə tətbiq olunur — hər hərfdə sorğu getməsin.
  const debouncedSearch = useDebounce(search.trim())

  // Lövhənin sorğu parametrləri. "...(şərt && { açar })" — şərt doğrudursa açar əlavə olunur, deyilsə
  // heç nə (false-u yaymaq obyektə heç nə qatmır). Filtr dəyişəndə parametrlər dəyişir → yeni sorğu.
  // sort: "-priority,dueDate" — əvvəl prioritet (azalan), sonra son tarix (artan).
  const taskParams = {
    project: projectId,
    limit: BOARD_LIMIT,
    sort: '-priority,dueDate',
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(priority && { priority }),
    ...(onlyMine && { assignee: 'me' }),
  }
  // skip: !project — layihə yüklənməyibsə (və ya tapılmayıbsa) tapşırıq sorğusu göndərilmir.
  // isFetching — hər yükləmədə (filtr dəyişəndə də) true; isLoading isə yalnız ilk dəfə.
  const {
    data: taskData,
    isFetching: tasksFetching,
    isError: tasksError,
  } = useGetTasksQuery(taskParams, { skip: !project })

  // Mutation-lar: status dəyişmə (Kanban), arxivləmə, silmə.
  const [updateTask] = useUpdateTaskMutation()
  const [updateProject, { isLoading: archiving }] = useUpdateProjectMutation()
  const [deleteProject, { isLoading: deleting }] = useDeleteProjectMutation()

  // openTaskId — açıq tapşırıq pəncərəsi; createStatus — yeni tapşırıq hansı sütunda yaradılır (null — bağlı).
  // editOpen — redaktə pəncərəsi; confirmDelete — silmə təsdiqi.
  const [openTaskId, setOpenTaskId] = useState(null)
  const [createStatus, setCreateStatus] = useState(null)
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  // ?tab=members — ana səhifədəki "Komandanı dəvət edin" addımı birbaşa Üzvlər bölməsini açır
  const [searchParams] = useSearchParams()
  // view — "board" (lövhə) və ya "members" (üzvlər). İlkin dəyər URL-dən götürülür.
  const [view, setView] = useState(searchParams.get('tab') === 'members' ? 'members' : 'board')

  // İcazələr: canManage — owner/manager/admin; isOwner — sahib və ya admin (silmə yalnız onlara).
  const canManage = MANAGE_ROLES.includes(myRole)
  const isOwner = myRole === 'owner' || myRole === 'admin'
  const archived = project?.status === 'archived'
  const hasFilters = Boolean(debouncedSearch || priority || onlyMine)

  // Kartı kim sürüşdürə bilər: owner/manager/admin və ya tapşırığı yaradan / icraçısı
  // useMemo burada funksiya qaytarır: canDrag(task). Funksiya yalnız asılılıqlar dəyişəndə yenidən yaradılır.
  // createdBy həm id (mətn), həm də populate olunmuş obyekt ola bilər — hər ikisi yoxlanılır.
  const canDrag = useMemo(
    () => (task) =>
      !archived &&
      (canManage ||
        task.createdBy === user?._id ||
        task.createdBy?._id === user?._id ||
        task.assignee?._id === user?._id),
    [archived, canManage, user?._id],
  )

  // Bütün hook-lar yuxarıda çağırılıb; erkən return-lər yalnız bundan sonra gəlir (hook qaydası).
  if (isLoading) return <DetailSkeleton />
  if (isError) {
    return (
      <Page>
        <div className="alert alert-error">
          <Icon name="alert" size={17} className="mt-px" />
          {getErrorMessage(error, 'Layihə tapılmadı. Silinmiş və ya sizə giriş verilməmiş ola bilər.')}
        </div>
        <div>
          <Link to="/projects" className="btn btn-ghost">
            <Icon name="arrowLeft" size={16} /> Layihələrə qayıt
          </Link>
        </div>
      </Page>
    )
  }

  // Kart başqa sütuna atılanda. projectId tasksApi-yə keşi (statistikanı) yeniləmək üçün ötürülür.
  async function handleStatusChange(task, status) {
    try {
      await updateTask({ id: task._id, projectId, status }).unwrap()
    } catch (err) {
      toast.error(err) // optimistic dəyişiklik avtomatik geri qaytarılır
    }
  }

  // Arxivlə / arxivdən çıxar — eyni PATCH sorğusu, yalnız status dəyişir.
  async function toggleArchive() {
    try {
      await updateProject({ id: projectId, status: archived ? 'active' : 'archived' }).unwrap()
      toast.success(archived ? 'Layihə arxivdən çıxarıldı' : 'Layihə arxivləndi')
    } catch (err) {
      toast.error(err)
    }
  }

  // Silindikdən sonra layihələr siyahısına keçid; replace — "Geri" ilə silinmiş səhifəyə qayıtmaq olmasın.
  async function handleDelete() {
    try {
      await deleteProject(projectId).unwrap()
      toast.success('Layihə silindi')
      navigate('/projects', { replace: true })
    } catch (err) {
      toast.error(err)
      setConfirmDelete(false)
    }
  }

  // Bütün filtrləri sıfırla.
  function clearFilters() {
    setSearch('')
    setPriority('')
    setOnlyMine(false)
  }

  // total — serverdəki ümumi say (lövhədə ən çox BOARD_LIMIT qədəri göstərilir).
  const tasks = taskData?.tasks ?? []
  const total = taskData?.meta?.total ?? 0

  // "⋯" menyusunun bəndləri. İcazə yoxdursa bənd false olur və .filter(Boolean) onu çıxarır.
  const menuItems = [
    canManage && { label: 'Layihəni redaktə et', icon: 'edit', onSelect: () => setEditOpen(true) },
    canManage && {
      label: archived ? 'Arxivdən çıxar' : 'Arxivlə',
      icon: archived ? 'unarchive' : 'archive',
      disabled: archiving,
      onSelect: toggleArchive,
    },
    isOwner && canManage && { divider: true },
    isOwner && { label: 'Layihəni sil', icon: 'trash', danger: true, onSelect: () => setConfirmDelete(true) },
  ].filter(Boolean)

  return (
    <Page width="wide">
      {/* "Çörək qırıntısı" (breadcrumb): Layihələr › layihənin adı */}
      <nav className="-mb-3 flex items-center gap-1 text-[13px] text-ink-3" aria-label="Yol">
        <Link to="/projects" className="text-ink-2 hover:text-ink">
          Layihələr
        </Link>
        <Icon name="chevronRight" size={14} />
        <span className="truncate" aria-current="page">
          {project.name}
        </span>
      </nav>

      {/* Başlıq: nişan, ad, rol, arxiv nişanı, üzvlər, təsvir və əməliyyat düymələri */}
      <PageHeader
        leading={<ProjectMark name={project.name} size={44} />}
        title={project.name}
        meta={
          <>
            <RoleBadge role={myRole} />
            {archived && (
              <span className="badge bg-warning-soft text-warning">
                <Icon name="archive" size={13} /> Arxivdə
              </span>
            )}
            <MemberStack members={project.members} onClick={() => setView('members')} />
          </>
        }
        subtitle={project.description}
        actions={
          <>
            {!archived && (
              <button type="button" className="btn btn-primary" onClick={() => setCreateStatus('todo')}>
                <Icon name="plus" size={16} /> Tapşırıq əlavə et
              </button>
            )}
            {menuItems.length > 0 && <Menu label="Layihə əməliyyatları" items={menuItems} />}
          </>
        }
      />

      {archived && (
        // Arxiv xəbərdarlığı: baxmaq olar, dəyişmək olmaz.
        <div className="alert alert-warning items-center">
          <Icon name="archive" size={17} />
          <span className="flex-1">Layihə arxivdədir: tapşırıqlara baxmaq olar, dəyişmək olmaz.</span>
          {canManage && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={toggleArchive} disabled={archiving}>
              Arxivdən çıxar
            </button>
          )}
        </div>
      )}

      <StatsStrip projectId={projectId} />

      {/* Lövhə / Üzvlər tabları; count — üzv sayı nişanı */}
      <Tabs
        label="Layihə bölmələri"
        value={view}
        onChange={setView}
        items={[
          { value: 'board', label: 'Lövhə', icon: 'board' },
          { value: 'members', label: 'Üzvlər', icon: 'users', count: project.members.length },
        ]}
      />

      {/* Lövhə görünüşü: filtrlər, xəbərdarlıqlar və Kanban */}
      {view === 'board' && (
        <>
          <Toolbar>
            <SearchInput value={search} onChange={setSearch} placeholder="Lövhədə axtar" />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              aria-label="Prioritet"
              className="w-auto min-w-40"
            >
              <option value="">Bütün prioritetlər</option>
              {TASK_PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
            {/* aria-pressed — açılıb-bağlanan düymə: vəziyyəti ekran oxuyucuya bildirilir, CSS-də (chip) üslub verilir */}
            <button type="button" className="chip min-h-10" aria-pressed={onlyMine} onClick={() => setOnlyMine((v) => !v)}>
              <Icon name="user" size={15} /> Yalnız mənimkilər
            </button>
            {hasFilters && (
              <button type="button" className="btn btn-quiet btn-sm" onClick={clearFilters}>
                <Icon name="x" size={14} /> Təmizlə
              </button>
            )}
          </Toolbar>

          {tasksError && (
            <div className="alert alert-error">
              <Icon name="alert" size={17} className="mt-px" />
              Tapşırıqları yükləmək olmadı. Səhifəni yeniləyin.
            </div>
          )}
          {/* Lövhə ən çox 100 tapşırıq göstərir — çoxdursa siyahı görünüşünə yönləndirilir */}
          {total > BOARD_LIMIT && (
            <div className="alert alert-info">
              <Icon name="info" size={17} className="mt-px" />
              <span>
                Lövhədə ilk {BOARD_LIMIT} tapşırıq göstərilir ({total} var). Hamısı üçün{' '}
                <Link to={`/tasks?project=${projectId}&assignee=all`}>siyahı görünüşünü</Link> açın.
              </span>
            </div>
          )}
          {hasFilters && !tasksFetching && tasks.length === 0 && (
            <p className="text-[14px] text-ink-2">
              Filtrlərə uyğun tapşırıq yoxdur.{' '}
              <button type="button" className="link-btn" onClick={clearFilters}>
                Filtrləri təmizlə
              </button>
            </p>
          )}

          {/* Yenidən yüklənərkən lövhə solğunlaşır; aria-busy — ekran oxuyucuya "yenilənir" deyir */}
          <div className={`transition-opacity ${tasksFetching ? 'opacity-60' : ''}`} aria-busy={tasksFetching}>
            <KanbanBoard
              tasks={tasks}
              canDrag={canDrag}
              canCreate={!archived}
              onOpen={setOpenTaskId}
              onStatusChange={handleStatusChange}
              onAdd={setCreateStatus}
            />
          </div>
        </>
      )}

      {/* Üzvlər görünüşü */}
      {view === 'members' && (
        <div className="max-w-205">
          <MembersPanel project={project} myRole={myRole} currentUserId={user?._id} />
        </div>
      )}

      {/* Pəncərələr həmişə render olunur, open / taskId ilə açılıb-bağlanır */}
      <TaskCreateModal
        open={Boolean(createStatus)}
        project={project}
        defaultStatus={createStatus ?? 'todo'}
        onClose={() => setCreateStatus(null)}
      />
      <TaskDetailModal taskId={openTaskId} onClose={() => setOpenTaskId(null)} />
      <ProjectFormModal open={editOpen} project={project} onClose={() => setEditOpen(false)} />
      <ConfirmDialog
        open={confirmDelete}
        title="Layihəni sil"
        message={`"${project.name}" layihəsi, bütün tapşırıqları və şərhləri birdəfəlik silinəcək. Bu əməliyyatı geri qaytarmaq olmur.`}
        confirmLabel="Layihəni sil"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setConfirmDelete(false)}
      />
    </Page>
  )
}