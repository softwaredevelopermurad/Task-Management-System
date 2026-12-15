/**
 * components/Badges.jsx — kiçik vizual hissələr:
 * status / prioritet / rol nişanları, son tarix, teq, say, progress zolağı
 */
import {
  DUE_TONE_STYLES,
  PRIORITY_LABEL,
  PRIORITY_STYLES,
  PROJECT_ROLES,
  ROLE_STYLES,
  STATUS_LABEL,
  STATUS_STYLES,
} from '../utils/constants'
import Icon from './Icon'

export function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_STYLES[status]?.badge ?? ''}`}>{STATUS_LABEL[status] ?? status}</span>
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`badge ${PRIORITY_STYLES[priority] ?? ''}`}>
      <span className="size-[7px] rounded-full bg-current" aria-hidden="true" />
      {PRIORITY_LABEL[priority] ?? priority}
    </span>
  )
}

export function RoleBadge({ role }) {
  return <span className={`badge ${ROLE_STYLES[role] ?? ''}`}>{PROJECT_ROLES[role] ?? role}</span>
}

/** due — utils/format.js → describeDue() nəticəsi: { text, tone } */
export function DueDate({ due, icon = false }) {
  if (!due) return null
  return (
    <span
      className={`inline-flex items-center gap-1 text-[12.5px] font-medium whitespace-nowrap ${DUE_TONE_STYLES[due.tone] ?? ''}`}
    >
      {icon && <Icon name="calendar" size={14} />}
      {due.text}
    </span>
  )
}

export function Tag({ children }) {
  return (
    <span className="rounded-[5px] border border-line bg-surface-2 px-[7px] py-px text-xs text-ink-2">{children}</span>
  )
}

export function Count({ children }) {
  return (
    <span className="inline-grid h-5 min-w-[22px] place-items-center rounded-full border border-line bg-surface-2 px-1.5 text-xs font-semibold text-ink-2">
      {children}
    </span>
  )
}

export function ProgressBar({ percent, label }) {
  return (
    <span
      className="block h-1.5 overflow-hidden rounded-full border border-line bg-surface-2"
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <span
        className="block h-full rounded-full bg-success transition-[width] duration-500"
        style={{ width: `${percent}%` }}
      />
    </span>
  )
}