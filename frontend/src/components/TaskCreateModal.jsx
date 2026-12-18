/**
 * components/TaskCreateModal.jsx — layihədə yeni tapşırıq
 */
import { useCreateTaskMutation } from '../api/tasksApi'
import { useToast } from '../hooks/useToast'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import { ProjectMark } from './Avatar'
import Icon from './Icon'
import Modal from './Modal'
import TaskForm from './TaskForm'

// ─────────────────────────────────────────────────────────────
// TaskCreateModal — props: open, onClose, project, defaultStatus (hansı sütundan açılıb).
// ─────────────────────────────────────────────────────────────
export default function TaskCreateModal({ open, onClose, project, defaultStatus }) {
  const [createTask, { isLoading, error, reset }] = useCreateTaskMutation()
  const toast = useToast()

  // Bağlayanda mutation vəziyyəti (xəta) sıfırlanır — növbəti açılışda köhnə xəta görünməsin.
  function close() {
    reset()
    onClose()
  }

  async function handleSubmit(values) {
    try {
      // Formanın dəyərlərinə layihənin id-si əlavə olunur.
      await createTask({ ...values, project: project._id }).unwrap()
      toast.success('Tapşırıq yaradıldı')
      close()
    } catch {
      // Xəta aşağıda formada göstərilir
    }
  }

  const fieldErrors = getFieldErrors(error)
  const generalError = error && !Object.keys(fieldErrors).length ? getErrorMessage(error) : ''

  return (
    <Modal
      open={open}
      onClose={close}
      size="lg"
      busy={isLoading}
      title={
        <span className="flex min-w-0 items-center gap-2">
          <ProjectMark name={project?.name} size={22} />
          <span className="truncate text-ink-2">{project?.name}</span>
          <Icon name="chevronRight" size={14} className="text-ink-3" />
          <span>Yeni tapşırıq</span>
        </span>
      }
    >
      {generalError && (
        <div className="alert alert-error">
          <Icon name="alert" size={17} className="mt-px" />
          {generalError}
        </div>
      )}
      {/* key={defaultStatus} — başqa sütunun "+" düyməsi ilə açılanda forma yenidən yaradılır, status düzgün gəlir */}
      {open && (
        <TaskForm
          key={defaultStatus}
          defaults={{ status: defaultStatus }}
          members={project?.members ?? []}
          submitting={isLoading}
          fieldErrors={fieldErrors}
          submitLabel="Tapşırığı yarat"
          onSubmit={handleSubmit}
          onCancel={close}
        />
      )}
    </Modal>
  )
}