/**
 * utils/constants.js
 * ------------------------------------------------------------
 * Backend-dəki dəyərlərlə EYNİ olmalıdır (models/Task.js, models/Project.js).
 */

export const TASK_STATUSES = [
  { value: 'todo', label: 'Ediləcək' },
  { value: 'in_progress', label: 'İcrada' },
  { value: 'review', label: 'Yoxlamada' },
  { value: 'done', label: 'Tamamlandı' },
]

export const TASK_PRIORITIES = [
  { value: 'low', label: 'Aşağı' },
  { value: 'medium', label: 'Orta' },
  { value: 'high', label: 'Yüksək' },
  { value: 'urgent', label: 'Təcili' },
]

export const PROJECT_ROLES = {
  owner: 'Sahib',
  manager: 'Menecer',
  member: 'Üzv',
  admin: 'Admin',
}

export const PROJECT_STATUSES = [
  { value: 'active', label: 'Aktiv' },
  { value: 'archived', label: 'Arxivdə' },
]

export const TASK_SORTS = [
  { value: '-createdAt', label: 'Ən yenilər' },
  { value: 'dueDate', label: 'Son tarix (yaxın)' },
  { value: '-priority', label: 'Prioritet (yüksək)' },
  { value: '-updatedAt', label: 'Son dəyişən' },
  { value: 'title', label: 'Ad (A–Z)' },
]

export const MANAGE_ROLES = ['owner', 'manager', 'admin']

// Backend limiti: bir sorğuda maksimum 100
export const BOARD_LIMIT = 100

const toMap = (list) => Object.fromEntries(list.map((i) => [i.value, i.label]))
export const STATUS_LABEL = toMap(TASK_STATUSES)
export const PRIORITY_LABEL = toMap(TASK_PRIORITIES)

/* ------------------------------------------------------------
 * Tailwind rəng klassları.
 * Klasslar TAM yazılmalıdır: Tailwind `text-${x}` kimi dinamik adları tanımır.
 * ------------------------------------------------------------ */
export const STATUS_STYLES = {
  todo: { badge: 'text-st-todo', dot: 'bg-st-todo', over: 'border-st-todo bg-st-todo/10' },
  in_progress: {
    badge: 'border-transparent bg-accent-soft text-st-progress',
    dot: 'bg-st-progress',
    over: 'border-st-progress bg-st-progress/10',
  },
  review: {
    badge: 'border-transparent bg-warning-soft text-st-review',
    dot: 'bg-st-review',
    over: 'border-st-review bg-st-review/10',
  },
  done: {
    badge: 'border-transparent bg-success-soft text-st-done',
    dot: 'bg-st-done',
    over: 'border-st-done bg-st-done/10',
  },
}

export const PRIORITY_STYLES = {
  low: 'text-ink-3',
  medium: 'text-st-progress',
  high: 'border-transparent bg-warning-soft text-warning',
  urgent: 'border-transparent bg-danger-soft text-danger',
}

export const ROLE_STYLES = {
  owner: 'border-transparent bg-accent-soft text-accent',
  manager: 'border-transparent bg-warning-soft text-st-review',
  admin: 'border-transparent bg-danger-soft text-danger',
  member: '',
}

export const DUE_TONE_STYLES = {
  danger: 'text-danger',
  warning: 'text-warning',
  normal: 'text-ink-2',
  muted: 'text-ink-3',
}