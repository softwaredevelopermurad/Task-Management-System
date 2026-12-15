/**
 * pages/ProjectDetail.jsx
 * ------------------------------------------------------------
 * Layihə səhifəsi: başlıq + statistika, Kanban lövhəsi (filtrlərlə),
 * üzvlər paneli, layihə ayarları (redaktə, arxiv, silmə).
 */
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  useDeleteProjectMutation,
  useGetProjectQuery,
  useGetProjectStatsQuery,
  useUpdateProjectMutation,
} from '../api/projectsApi'
import { useGetTasksQuery, useUpdateTaskMutation } from '../api/tasksApi'
import { ProgressBar, RoleBadge } from '../components/Badges'
import ConfirmDialog from '../components/ConfirmDialog'
import Icon from '../components/Icon'
import KanbanBoard from '../components/KanbanBoard'
import MembersPanel from '../components/MembersPanel'
import { Page, PageHeader, Toolbar } from '../components/Page'
import ProjectFormModal from '../components/ProjectFormModal'
import SearchInput from '../components/SearchInput'
import Segmented from '../components/Segmented'
import { PageLoader } from '../components/Spinner'
import TaskCreateModal from '../components/TaskCreateModal'
import TaskDetailModal from '../components/TaskDetailModal'
import { useAuth } from '../hooks/useAuth'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../hooks/useToast'
import { BOARD_LIMIT, MANAGE_ROLES, TASK_PRIORITIES } from '../utils/constants'
import { getErrorMessage } from '../utils/errors'

const VIEWS = [
  { value: 'board', label: 'Lövhə', icon: 'board' },
  { value: 'members', label: 'Üzvlər', icon: 'users' },
]

function StatsStrip({ projectId }) {
  const { data } = useGetProjectStatsQuery(projectId)
  if (!data) return null

  const items = [
    { label: 'Cəmi', value: data.total },
    { label: 'Tamamlanıb', value: `${data.completionRate}%` },
    { label: 'Gecikən', value: data.overdue, danger: data.overdue > 0 },
  ]

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3.5 rounded-[10px] border border-line bg-surface px-5 py-3.5">
      {items.map((item) => (
        <div key={item.label} className={`grid ${item.danger ? 'text-danger' : ''}`}>
          <span className="text-[13px] text-ink-2">{item.label}</span>
          <strong className="text-xl leading-tight font-semibold">{item.value}</strong>
        </div>
      ))}
      <div className="flex-[1_1_200px]">
        <ProgressBar percent={data.completionRate} label={`${data.completionRate}% tamamlanıb`} />
      </div>
    </div>
  )
}

export default function ProjectDetail() {
  const { projectId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const { data, isLoading, isError, error } = useGetProjectQuery(projectId)
  const project = data?.project
  const myRole = data?.myRole
  useDocumentTitle(project?.name ?? 'Layihə')

  // Lövhə filtrləri
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('')
  const [onlyMine, setOnlyMine] = useState(false)
  const debouncedSearch = useDebounce(search.trim())

  const taskParams = {
    project: projectId,
    limit: BOARD_LIMIT,
    sort: '-priority,dueDate',
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(priority && { priority }),
    ...(onlyMine && { assignee: 'me' }),
  }
  const {
    data: taskData,
    isFetching: tasksFetching,
    isError: tasksError,
  } = useGetTasksQuery(taskParams, { skip: !project })

  const [updateTask] = useUpdateTaskMutation()
  const [updateProject, { isLoading: archiving }] = useUpdateProjectMutation()
  const [deleteProject, { isLoading: deleting }] = useDeleteProjectMutation()

  const [openTaskId, setOpenTaskId] = useState(null)
  const [createStatus, setCreateStatus] = useState(null)
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [view, setView] = useState('board')

  const canManage = MANAGE_ROLES.includes(myRole)
  const isOwner = myRole === 'owner' || myRole === 'admin'
  const archived = project?.status === 'archived'

  // Kartı kim sürüşdürə bilər: owner/manager/admin və ya tapşırığı yaradan / icraçısı
  const canDrag = useMemo(
    () => (task) =>
      !archived &&
      (canManage ||
        task.createdBy === user?._id ||
        task.createdBy?._id === user?._id ||
        task.assignee?._id === user?._id),
    [archived, canManage, user?._id],
  )

  if (isLoading) return <PageLoader />
  if (isError) {
    return (
      <Page>
        <div className="alert alert-error">{getErrorMessage(error, 'Layihə tapılmadı.')}</div>
        <div>
          <Link to="/projects" className="btn btn-ghost">
            <Icon name="chevronLeft" size={16} /> Layihələrə qayıt
          </Link>
        </div>
      </Page>
    )
  }

  async function handleStatusChange(task, status) {
    try {
      await updateTask({ id: task._id, projectId, status }).unwrap()
    } catch (err) {
      toast.error(err) // optimistic dəyişiklik avtomatik geri qaytarılır
    }
  }

  async function toggleArchive() {
    try {
      await updateProject({ id: projectId, status: archived ? 'active' : 'archived' }).unwrap()
      toast.success(archived ? 'Layihə arxivdən çıxarıldı' : 'Layihə arxivləndi')
    } catch (err) {
      toast.error(err)
    }
  }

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

  const tasks = taskData?.tasks ?? []
  const total = taskData?.meta?.total ?? 0

  return (
    <Page width="wide">
      <nav className="-mb-2 flex items-center gap-1.5 text-[13.5px] text-ink-3" aria-label="Yol">
        <Link to="/projects" className="text-ink-2">
          Layihələr
        </Link>
        <Icon name="chevronRight" size={14} />
        <span className="truncate">{project.name}</span>
      </nav>

      <PageHeader
        title={
          <>
            {project.name} <RoleBadge role={myRole} />
            {archived && <span className="badge">Arxivdə</span>}
          </>
        }
        subtitle={project.description}
        actions={
          <>
            {canManage && (
              <>
                <button type="button" className="btn btn-ghost" onClick={() => setEditOpen(true)}>
                  <Icon name="edit" size={16} /> Redaktə
                </button>
                <button type="button" className="btn btn-ghost" onClick={toggleArchive} disabled={archiving}>
                  <Icon name="archive" size={16} /> {archived ? 'Arxivdən çıxar' : 'Arxivlə'}
                </button>
              </>
            )}
            {isOwner && (
              <button type="button" className="btn btn-ghost text-danger" onClick={() => setConfirmDelete(true)}>
                <Icon name="trash" size={16} /> Sil
              </button>
            )}
            {!archived && (
              <button type="button" className="btn btn-primary" onClick={() => setCreateStatus('todo')}>
                <Icon name="plus" size={16} /> Tapşırıq
              </button>
            )}
          </>
        }
      />

      <StatsStrip projectId={projectId} />

      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Tapşırıq axtar…" />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          aria-label="Prioritet"
          className="w-auto min-w-[150px]"
        >
          <option value="">Bütün prioritetlər</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
          Yalnız mənimkilər
        </label>
        <Segmented label="Görünüş" options={VIEWS} value={view} onChange={setView} />
      </Toolbar>

      {view === 'board' && (
        <>
          {tasksError && <div className="alert alert-error">Tapşırıqlar yüklənmədi.</div>}
          {total > BOARD_LIMIT && (
            <div className="alert alert-info">
              Lövhədə ilk {BOARD_LIMIT} tapşırıq göstərilir ({total} var). Hamısını görmək üçün{' '}
              <Link to={`/tasks?project=${projectId}&assignee=all`}>siyahı görünüşünə</Link> keçin.
            </div>
          )}
          <div className={`transition-opacity ${tasksFetching ? 'opacity-60' : ''}`}>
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

      {view === 'members' && <MembersPanel project={project} myRole={myRole} currentUserId={user?._id} />}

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
        message={`"${project.name}" layihəsi, bütün tapşırıqları və şərhləri birdəfəlik silinəcək. Bu əməliyyat geri qaytarıla bilməz.`}
        confirmLabel="Birdəfəlik sil"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setConfirmDelete(false)}
      />
    </Page>
  )
}