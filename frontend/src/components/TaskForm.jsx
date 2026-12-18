/**
 * components/TaskForm.jsx
 * ------------------------------------------------------------
 * Tapşırıq yaratmaq və redaktə etmək üçün ortaq forma.
 * onSubmit-ə backend-in gözlədiyi formatda dəyərlər gedir.
 */
import { useState } from 'react'
import { statusStyle, TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants'
// Tarix çevirmələri (input ↔ ISO) və teqləri mətndən massivə çevirmək — utils/format.js.
import { fromDateInputValue, parseTags, toDateInputValue } from '../utils/format'
import { Tag } from './Badges'
import Icon from './Icon'
import { Spinner } from './Spinner'

// ─────────────────────────────────────────────────────────────
// initialValues — formanın ilkin dəyərləri: redaktədə tapşırıqdan, yaratmada boş/default.
// Bütün dəyərlər input-lar üçün mətn formasındadır.
// ─────────────────────────────────────────────────────────────
function initialValues(task, defaults) {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? defaults?.status ?? 'todo',
    priority: task?.priority ?? 'medium',
    // assignee populate olunubsa obyektdir ({ _id, name }), olunmayıbsa id mətni — hər iki hal nəzərə alınır.
    assignee: task?.assignee?._id ?? task?.assignee ?? '',
    dueDate: toDateInputValue(task?.dueDate),
    // Massiv → "a, b, c" mətni (input üçün).
    tags: (task?.tags ?? []).join(', '),
  }
}

// Sahənin altında qırmızı xəta mesajı. Mesaj yoxdursa heç nə çəkilmir.
function FieldError({ children }) {
  if (!children) return null
  return (
    <small className="field-error">
      <Icon name="alert" size={13} /> {children}
    </small>
  )
}

// ─────────────────────────────────────────────────────────────
// TaskForm — tapşırıq forması. API çağırmır: dəyərləri hazırlayıb onSubmit-ə verir,
// sorğunu valideyn göndərir (məs. TaskCreateModal).
//   task        — redaktə olunan tapşırıq (yeni tapşırıqda yoxdur)
//   defaults    — yeni tapşırıq üçün ilkin dəyərlər (məs. { status })
//   members     — icraçı seçimi üçün layihə üzvləri
//   submitting  — sorğu gedir (düymələr bloklanır)
//   fieldErrors — serverdən gələn sahə xətaları
// ─────────────────────────────────────────────────────────────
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
  // useState(() => ...) — "lazy" ilkin dəyər: funksiya yalnız ilk render-də çağırılır.
  const [values, setValues] = useState(() => initialValues(task, defaults))
  const [localError, setLocalError] = useState('')

  // set("title") — həmin sahə üçün onChange funksiyası qaytarır (funksiya qaytaran funksiya).
  // [field]: ... — hesablanan açar; ...v — qalan sahələr olduğu kimi saxlanılır.
  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))
  // Yazılan mətndən canlı teq siyahısı (önizləmə və say üçün).
  const tags = parseTags(values.tags)

  // Başlıq boşdursa lokal xəta; yoxsa dəyərlər backend formatına salınıb onSubmit-ə ötürülür.
  function handleSubmit(e) {
    e.preventDefault()
    if (!values.title.trim()) {
      setLocalError('Başlıq yazın — tapşırıq lövhədə bu adla görünəcək')
      return
    }
    setLocalError('')
    onSubmit({
      title: values.title.trim(),
      description: values.description.trim(),
      status: values.status,
      priority: values.priority,
      // Boş seçim ("") → null (icraçı yoxdur).
      assignee: values.assignee || null,
      // "2026-12-31" → həmin günün sonu, ISO formatında (utils/format.js).
      dueDate: fromDateInputValue(values.dueDate),
      tags,
    })
  }

  const titleError = localError || fieldErrors.title

  return (
    // noValidate — brauzerin öz yoxlaması söndürülüb, xətalar FieldError ilə göstərilir.
    <form className="grid gap-5" onSubmit={handleSubmit} noValidate>
      <label className="field">
        <span>Başlıq</span>
        <input
          value={values.title}
          onChange={set('title')}
          maxLength={200}
          autoFocus
          data-autofocus
          aria-invalid={Boolean(titleError)}
          placeholder="Məs.: Giriş səhifəsinin dizaynı"
          className="text-[16px] font-medium"
        />
        <FieldError>{titleError}</FieldError>
      </label>

      <label className="field">
        <span>Təsvir</span>
        <textarea
          value={values.description}
          onChange={set('description')}
          rows={4}
          maxLength={5000}
          placeholder="Nə edilməlidir, hansı nəticə gözlənilir, faydalı linklər…"
        />
      </label>

      {/* Status, prioritet, icraçı, son tarix — telefonda bir sütun, böyük ekranda iki */}
      <div className="grid grid-cols-1 gap-4 rounded-panel bg-surface-2 p-4 sm:grid-cols-2">
        <label className="field">
          <span>Status</span>
          {/* Seçilmiş statusun rəngli nöqtəsi select-in içində, solda göstərilir */}
          <span className="relative flex items-center">
            <span
              className={`pointer-events-none absolute left-3 size-2 rounded-full ${statusStyle(values.status).dot}`}
              aria-hidden="true"
            />
            <select value={values.status} onChange={set('status')} className="pl-7">
              {TASK_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </span>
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
          <select value={values.assignee} onChange={set('assignee')} aria-invalid={Boolean(fieldErrors.assignee)}>
            <option value="">Təyin edilməyib</option>
            {/* İcraçı yalnız layihə üzvlərindən seçilə bilər */}
            {members.map((m) => (
              <option key={m.user._id} value={m.user._id}>
                {m.user.name}
              </option>
            ))}
          </select>
          <FieldError>{fieldErrors.assignee}</FieldError>
        </label>

        <label className="field">
          <span>Son tarix</span>
          <input
            type="date"
            value={values.dueDate}
            onChange={set('dueDate')}
            aria-invalid={Boolean(fieldErrors.dueDate)}
          />
          <FieldError>{fieldErrors.dueDate}</FieldError>
        </label>
      </div>

      <label className="field">
        <span>Teqlər</span>
        <input
          value={values.tags}
          onChange={set('tags')}
          placeholder="dizayn, backend, təcili"
          aria-invalid={Boolean(fieldErrors.tags)}
        />
        {/* Teqlərin önizləməsi və sayı; boşdursa ipucu */}
        {tags.length > 0 ? (
          <span className="flex flex-wrap items-center gap-1">
            {tags.map((t) => (
              <Tag key={t}>{t}</Tag>
            ))}
            <small className="hint ml-1">{tags.length} / 10</small>
          </span>
        ) : (
          <small className="hint">Vergüllə ayırın, ən çoxu 10 teq</small>
        )}
        <FieldError>{fieldErrors.tags}</FieldError>
      </label>

      {/* Düymə paneli; telefonda (max-sm) ekranın aşağısına yapışır (sticky) */}
      <div className="-mx-5 -mb-5 flex justify-end gap-2 border-t border-line bg-surface-2 px-5 py-3 max-sm:sticky max-sm:bottom-0">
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