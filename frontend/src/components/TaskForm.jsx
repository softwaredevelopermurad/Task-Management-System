/**
 * components/TaskForm.jsx
 * ------------------------------------------------------------
 * Tapşırıq yaratmaq və redaktə etmək üçün ortaq forma.
 * onSubmit-ə backend-in gözlədiyi formatda dəyərlər gedir.
 */
import { useState } from 'react'
import { TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants'
import { fromDateInputValue, parseTags, toDateInputValue } from '../utils/format'
import { Spinner } from './Spinner'

function initialValues(task, defaults) {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? defaults?.status ?? 'todo',
    priority: task?.priority ?? 'medium',
    assignee: task?.assignee?._id ?? task?.assignee ?? '',
    dueDate: toDateInputValue(task?.dueDate),
    tags: (task?.tags ?? []).join(', '),
  }
}

export default function TaskForm({
  task,
  defaults,
  members = [],
  submitting,
  fieldErrors = {},
  submitLabel = 'Yadda saxla',
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState(() => initialValues(task, defaults))
  const [localError, setLocalError] = useState('')

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))

  function handleSubmit(e) {
    e.preventDefault()
    if (!values.title.trim()) {
      setLocalError('Başlıq boş ola bilməz')
      return
    }
    setLocalError('')
    onSubmit({
      title: values.title.trim(),
      description: values.description.trim(),
      status: values.status,
      priority: values.priority,
      assignee: values.assignee || null,
      dueDate: fromDateInputValue(values.dueDate),
      tags: parseTags(values.tags),
    })
  }

  const titleError = localError || fieldErrors.title

  return (
    <form className="grid gap-4" onSubmit={handleSubmit} noValidate>
      <label className="field">
        <span>Başlıq *</span>
        <input
          value={values.title}
          onChange={set('title')}
          maxLength={200}
          autoFocus
          aria-invalid={Boolean(titleError)}
          placeholder="Məs.: Giriş səhifəsinin dizaynı"
        />
        {titleError && <small className="field-error">{titleError}</small>}
      </label>

      <label className="field">
        <span>Təsvir</span>
        <textarea
          value={values.description}
          onChange={set('description')}
          rows={4}
          maxLength={5000}
          placeholder="Detallar, linklər, qeydlər…"
        />
      </label>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className="field">
          <span>Status</span>
          <select value={values.status} onChange={set('status')}>
            {TASK_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Prioritet</span>
          <select value={values.priority} onChange={set('priority')}>
            {TASK_PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>İcraçı</span>
          <select value={values.assignee} onChange={set('assignee')}>
            <option value="">Təyin edilməyib</option>
            {members.map((m) => (
              <option key={m.user._id} value={m.user._id}>
                {m.user.name}
              </option>
            ))}
          </select>
          {fieldErrors.assignee && <small className="field-error">{fieldErrors.assignee}</small>}
        </label>

        <label className="field">
          <span>Son tarix</span>
          <input type="date" value={values.dueDate} onChange={set('dueDate')} />
          {fieldErrors.dueDate && <small className="field-error">{fieldErrors.dueDate}</small>}
        </label>
      </div>

      <label className="field">
        <span>Teqlər</span>
        <input value={values.tags} onChange={set('tags')} placeholder="dizayn, backend, təcili" />
        <small className="hint">Vergüllə ayırın, maksimum 10</small>
        {fieldErrors.tags && <small className="field-error">{fieldErrors.tags}</small>}
      </label>

      <div className="mt-1 flex justify-end gap-2.5">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            Ləğv et
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting && <Spinner size={14} />}
          {submitLabel}
        </button>
      </div>
    </form>
  )
}