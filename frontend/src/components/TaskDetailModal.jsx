/**
 * components/TaskDetailModal.jsx
 * ------------------------------------------------------------
 * Tapşırığın tam görünüşü: detallar, sürətli status dəyişimi,
 * redaktə, silmə və şərhlər. Bir neçə səhifədən istifadə olunur.
 */
import { useState } from 'react'
import { Link } from 'react-router'
import { useGetProjectQuery } from '../api/projectsApi'
import { useDeleteTaskMutation, useGetTaskQuery, useUpdateTaskMutation } from '../api/tasksApi'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { MANAGE_ROLES, TASK_STATUSES } from '../utils/constants'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import { describeDue, formatDate, formatDateTime } from '../utils/format'
import Avatar from './Avatar'
import { DueDate, PriorityBadge, StatusBadge, Tag } from './Badges'
import Comments from './Comments'
import ConfirmDialog from './ConfirmDialog'
import Icon from './Icon'
import Modal from './Modal'
import { Spinner } from './Spinner'
import TaskForm from './TaskForm'

function Person({ user, empty = 'Təyin edilməyib' }) {
  if (!user) return <span className="text-ink-2">{empty}</span>
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar name={user.name} size={22} />
      {user.name}
    </span>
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
      onClose()
    } catch (err) {
      toast.error(err)
    }
  }

  const fieldErrors = getFieldErrors(updateError)
  const editError = updateError && !Object.keys(fieldErrors).length ? getErrorMessage(updateError) : ''

  return (
    <Modal open={Boolean(taskId)} onClose={onClose} title={editing ? 'Tapşırığı redaktə et' : 'Tapşırıq'} size="lg">
      {isLoading && (
        <div className="grid place-items-center py-10">
          <Spinner size={26} />
        </div>
      )}

      {isError && <div className="alert alert-error">{getErrorMessage(error, 'Tapşırıq yüklənmədi.')}</div>}

      {task && editing && (
        <>
          {editError && <div className="alert alert-error">{editError}</div>}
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
        <div className="grid gap-[18px]">
          {archived && <div className="alert alert-info">Bu layihə arxivdədir — dəyişiklik etmək mümkün deyil.</div>}

          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <h3 className="text-xl font-semibold wrap-anywhere">{task.title}</h3>
            <div className="flex flex-wrap items-center gap-2">
              {canEdit && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>
                  <Icon name="edit" size={15} /> Redaktə
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm text-danger"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Icon name="trash" size={15} /> Sil
                </button>
              )}
            </div>
          </div>

          <dl className="m-0 grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-x-5 gap-y-3.5 rounded-[10px] bg-surface-2 p-4 [&_dd]:m-0 [&_dd]:text-sm [&_dt]:mb-1 [&_dt]:text-[12.5px] [&_dt]:font-semibold [&_dt]:text-ink-3">
            <div>
              <dt>Status</dt>
              <dd>
                {canEdit ? (
                  <select
                    className="select-inline"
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
                ) : (
                  <StatusBadge status={task.status} />
                )}
              </dd>
            </div>
            <div>
              <dt>Prioritet</dt>
              <dd>
                <PriorityBadge priority={task.priority} />
              </dd>
            </div>
            <div>
              <dt>İcraçı</dt>
              <dd>
                <Person user={task.assignee} />
              </dd>
            </div>
            <div>
              <dt>Son tarix</dt>
              <dd>
                {task.dueDate ? (
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    {formatDate(task.dueDate)}
                    {due && due.tone !== 'muted' && <DueDate due={due} />}
                  </span>
                ) : (
                  <span className="text-ink-2">Yoxdur</span>
                )}
              </dd>
            </div>
            <div>
              <dt>Layihə</dt>
              <dd>
                {task.project ? (
                  <Link to={`/projects/${task.project._id}`} onClick={onClose}>
                    {task.project.name}
                  </Link>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div>
              <dt>Yaradan</dt>
              <dd>
                <Person user={task.createdBy} empty="—" />
              </dd>
            </div>
          </dl>

          {task.tags?.length > 0 && (
            <div className="flex flex-wrap gap-[5px]">
              {task.tags.map((tag) => (
                <Tag key={tag}>{tag}</Tag>
              ))}
            </div>
          )}

          <div>
            {task.description ? (
              <p className="whitespace-pre-wrap wrap-anywhere">{task.description}</p>
            ) : (
              <p className="text-ink-2">Təsvir əlavə edilməyib.</p>
            )}
          </div>

          <p className="text-[13px] text-ink-2">
            Yaradılıb: {formatDateTime(task.createdAt)} · Yenilənib: {formatDateTime(task.updatedAt)}
            {task.completedAt && ` · Tamamlanıb: ${formatDateTime(task.completedAt)}`}
          </p>

          <Comments taskId={task._id} currentUserId={user?._id} canModerate={canModerate} readOnly={archived} />
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Tapşırığı sil"
        message={`"${task?.title ?? ''}" və onun bütün şərhləri birdəfəlik silinəcək.`}
        confirmLabel="Sil"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setConfirmDelete(false)}
      />
    </Modal>
  )
}