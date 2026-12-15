/**
 * components/TaskCreateModal.jsx — layihədə yeni tapşırıq
 */
import { useCreateTaskMutation } from '../api/tasksApi'
import { useToast } from '../hooks/useToast'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import Modal from './Modal'
import TaskForm from './TaskForm'

export default function TaskCreateModal({ open, onClose, project, defaultStatus }) {
  const [createTask, { isLoading, error, reset }] = useCreateTaskMutation()
  const toast = useToast()

  function close() {
    reset()
    onClose()
  }

  async function handleSubmit(values) {
    try {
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
    <Modal open={open} onClose={close} title="Yeni tapşırıq" size="lg" busy={isLoading}>
      {generalError && <div className="alert alert-error">{generalError}</div>}
      {open && (
        <TaskForm
          key={defaultStatus}
          defaults={{ status: defaultStatus }}
          members={project?.members ?? []}
          submitting={isLoading}
          fieldErrors={fieldErrors}
          submitLabel="Yarat"
          onSubmit={handleSubmit}
          onCancel={close}
        />
      )}
    </Modal>
  )
}