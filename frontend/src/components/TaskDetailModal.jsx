/**
 * components/TaskDetailModal.jsx
 * ------------------------------------------------------------
 * Tapşırığın tam görünüşü. Geniş ekranda iki sütun:
 *   solda   — başlıq, təsvir, teqlər, şərhlər (oxumaq və müzakirə)
 *   sağda   — xüsusiyyətlər: status, prioritet, icraçı, tarix (bir baxışda)
 * Telefonda xüsusiyyətlər başlığın dərhal altında gəlir.
 * Bir neçə səhifədən istifadə olunur.
 */
import { useState } from 'react'
import { Link } from 'react-router'
import { useGetProjectQuery } from '../api/projectsApi'
import { useDeleteTaskMutation, useGetTaskQuery, useUpdateTaskMutation } from '../api/tasksApi'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { MANAGE_ROLES, statusStyle, TASK_STATUSES } from '../utils/constants'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import { describeDue, formatDate, formatDateTime } from '../utils/format'
import Avatar, { ProjectMark } from './Avatar'
import { DueDate, PriorityBadge, StatusBadge, Tag } from './Badges'
import Comments from './Comments'
import ConfirmDialog from './ConfirmDialog'
import Icon from './Icon'
import Modal from './Modal'
import { Skeleton } from './Spinner'
import TaskForm from './TaskForm'

function Person({ user, empty = 'Təyin edilməyib' }) {
  if (!user) return <span className="text-ink-3">{empty}</span>
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar name={user.name} size={22} />
      <span className="truncate">{user.name}</span>
    </span>
  )
}

function Property({ label, children }) {
  return (
    <div className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-3 md:grid-cols-1 md:gap-1.5">
      <dt className="text-[13px] text-ink-3">{label}</dt>
      <dd className="m-0 min-h-8 content-center text-[14px]">{children}</dd>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="grid gap-4 p-6" role="status" aria-label="Yüklənir">
      <Skeleton className="h-7 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="mt-4 h-24 w-full rounded-card" />
    </div>
  )
}

export default function TaskDetailModal({ taskId, onClose }) {
  const { user } = useAuth()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const { data, isLoading, isError, error } = useGetTaskQuery(taskId, { skip: !taskId })
  const task = data?.task
  const projectId = task?.project?._id
  const { data: projectData } = useGetProjectQuery(projectId, { skip: !projectId })

  const [updateTask, { isLoading: updating, error: updateError, reset: resetUpdate }] = useUpdateTaskMutation()
  const [deleteTask, { isLoading: deleting }] = useDeleteTaskMutation()

  const archived = task?.project?.status === 'archived'
  const canEdit = Boolean(data?.permissions?.canEdit) && !archived
  const canDelete = Boolean(data?.permissions?.canDelete)
  const canModerate = MANAGE_ROLES.includes(data?.myRole)
  const due = describeDue(task?.dueDate, task?.status)

  function close() {
    setEditing(false)
    resetUpdate()
    onClose()
  }

  async function changeStatus(status) {
    try {
      await updateTask({ id: task._id, projectId, status }).unwrap()
    } catch (err) {
      toast.error(err)
    }
  }

  async function saveEdit(values) {
    try {
      await updateTask({ id: task._id, projectId, ...values }).unwrap()
      toast.success('Dəyişikliklər yadda saxlanıldı')
      setEditing(false)
    } catch {
      // formada göstərilir
    }
  }

  async function handleDelete() {
    try {
      await deleteTask({ id: task._id, projectId }).unwrap()
      toast.success('Tapşırıq silindi')
      setConfirmDelete(false)
      close()
    } catch (err) {
      toast.error(err)
    }
  }

  const fieldErrors = getFieldErrors(updateError)
  const editError = updateError && !Object.keys(fieldErrors).length ? getErrorMessage(updateError) : ''

  const title = editing ? (
    'Tapşırığı redaktə et'
  ) : task?.project ? (
    <Link
      to={`/projects/${task.project._id}`}
      onClick={close}
      className="flex min-w-0 items-center gap-2 text-ink no-underline hover:no-underline"
      title="Layihəyə keç"
    >
      <ProjectMark name={task.project.name} size={22} />
      <span className="truncate hover:underline">{task.project.name}</span>
    </Link>
  ) : (
    'Tapşırıq'
  )

  const actions =
    task && !editing ? (
      <>
        {canEdit && (
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setEditing(true)}>
            <Icon name="edit" size={15} /> Redaktə et
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            className="icon-btn text-ink-2 hover:bg-danger-soft hover:text-danger"
            onClick={() => setConfirmDelete(true)}
            aria-label="Tapşırığı sil"
            title="Sil"
          >
            <Icon name="trash" size={17} />
          </button>
        )}
        <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
      </>
    ) : null

  return (
    <Modal
      open={Boolean(taskId)}
      onClose={close}
      title={title}
      actions={actions}
      size={editing ? 'lg' : 'xl'}
      bodyClassName={editing ? 'grid gap-4 p-5' : ''}
    >
      {isLoading && <LoadingState />}

      {isError && (
        <div className="p-5">
          <div className="alert alert-error">
            <Icon name="alert" size={17} className="mt-px" />
            {getErrorMessage(error, 'Tapşırıq yüklənmədi. Silinmiş ola bilər.')}
          </div>
        </div>
      )}

      {task && editing && (
        <>
          {editError && (
            <div className="alert alert-error">
              <Icon name="alert" size={17} className="mt-px" />
              {editError}
            </div>
          )}
          <TaskForm
            task={task}
            members={projectData?.project?.members ?? []}
            submitting={updating}
            fieldErrors={fieldErrors}
            onSubmit={saveEdit}
            onCancel={() => {
              resetUpdate()
              setEditing(false)
            }}
          />
        </>
      )}

      {task && !editing && (
        <div className="grid md:grid-cols-[minmax(0,1fr)_292px]">
          {/* Başlıq — hər iki sütunun üstündə */}
          <div className="grid gap-3 px-6 pt-6 pb-5 md:col-span-2">
            {archived && (
              <div className="alert alert-info">
                <Icon name="archive" size={17} className="mt-px" />
                Layihə arxivdədir — tapşırığı dəyişmək mümkün deyil.
              </div>
            )}
            <h3
              className={`text-[22px] leading-tight font-bold tracking-[-0.02em] wrap-anywhere ${
                task.status === 'done' ? 'text-ink-2' : ''
              }`}
            >
              {task.title}
            </h3>
          </div>

          {/* Xüsusiyyətlər */}
          <aside className="border-y border-line bg-surface-2 px-6 py-4 md:order-last md:border-y-0 md:border-t md:border-l md:px-5 md:py-5">
            <dl className="m-0 grid gap-3 md:gap-4">
              <Property label="Status">
                {canEdit ? (
                  <span className="relative flex items-center">
                    <span
                      className={`pointer-events-none absolute left-2.5 size-2 rounded-full ${statusStyle(task.status).dot}`}
                      aria-hidden="true"
                    />
                    <select
                      className="select-inline w-full pl-7 font-medium"
                      value={task.status}
                      onChange={(e) => changeStatus(e.target.value)}
                      disabled={updating}
                      aria-label="Status"
                    >
                      {TASK_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </span>
                ) : (
                  <StatusBadge status={task.status} />
                )}
              </Property>
              <Property label="Prioritet">
                <PriorityBadge priority={task.priority} />
              </Property>
              <Property label="İcraçı">
                <Person user={task.assignee} />
              </Property>
              <Property label="Son tarix">
                {task.dueDate ? (
                  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {formatDate(task.dueDate)}
                    {due && due.tone !== 'muted' && <DueDate due={due} />}
                  </span>
                ) : (
                  <span className="text-ink-3">Yoxdur</span>
                )}
              </Property>
              <Property label="Yaradan">
                <Person user={task.createdBy} empty="—" />
              </Property>
            </dl>

            <div className="mt-4 grid gap-1 border-t border-line pt-4 text-[12.5px] text-ink-3">
              <span>Yaradılıb: {formatDateTime(task.createdAt)}</span>
              <span>Yenilənib: {formatDateTime(task.updatedAt)}</span>
              {task.completedAt && <span>Tamamlanıb: {formatDateTime(task.completedAt)}</span>}
            </div>
          </aside>

          {/* Məzmun */}
          <div className="grid content-start gap-6 px-6 pt-5 pb-6 md:border-t md:border-line">
            <div className="grid gap-3">
              {task.description ? (
                <p className="max-w-[68ch] leading-relaxed whitespace-pre-wrap wrap-anywhere">{task.description}</p>
              ) : (
                <p className="text-ink-3">Təsvir yoxdur.</p>
              )}
              {task.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {task.tags.map((tag) => (
                    <Tag key={tag}>{tag}</Tag>
                  ))}
                </div>
              )}
            </div>

            <Comments taskId={task._id} currentUserId={user?._id} canModerate={canModerate} readOnly={archived} />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Tapşırığı sil"
        message={`"${task?.title ?? ''}" və onun bütün şərhləri birdəfəlik silinəcək.`}
        confirmLabel="Tapşırığı sil"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setConfirmDelete(false)}
      />
    </Modal>
  )
}