/**
 * components/Badges.jsx — kiçik vizual hissələr:
 * status / prioritet / rol nişanları, son tarix, teq, say,
 * progress zolağı və FlowBar (mərhələlər üzrə bölgü)
 */
import {
  DUE_TONE_STYLES,
  PRIORITY_LABEL,
  priorityStyle,
  PROJECT_ROLES,
  ROLE_STYLES,
  STATUS_LABEL,
  statusStyle,
  TASK_STATUSES,
} from '../utils/constants'
import Icon from './Icon'

export function StatusDot({ status, className = '' }) {
  return <span className={`size-2 shrink-0 rounded-full ${statusStyle(status).dot} ${className}`} aria-hidden="true" />
}

export function StatusBadge({ status }) {
  return (
    <span className="badge border border-line bg-surface text-ink">
      <StatusDot status={status} />
      {STATUS_LABEL[status] ?? status}
    </span>
  )
}

/** Prioritet: 4 zolaqlı siqnal + ad. compact — yalnız siqnal (ad tooltip-də) */
export function PriorityBadge({ priority, compact = false }) {
  const { level, color } = priorityStyle(priority)
  const label = PRIORITY_LABEL[priority] ?? priority
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap ${color}`}
      title={compact ? `Prioritet: ${label}` : undefined}
    >
      <span className="flex h-3 items-end gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`w-0.75 rounded-[1px] ${i <= level ? 'bg-current' : 'bg-current opacity-20'}`}
            style={{ height: `${i * 25}%` }}
          />
        ))}
      </span>
      {compact ? <span className="sr-only">Prioritet: {label}</span> : label}
    </span>
  )
}

export function RoleBadge({ role }) {
  if (!role) return null
  return <span className={`badge ${ROLE_STYLES[role] ?? ROLE_STYLES.member}`}>{PROJECT_ROLES[role] ?? role}</span>
}

/** due — utils/format.js → describeDue() nəticəsi: { text, tone } */
export function DueDate({ due, icon = false }) {
  if (!due) return null
  const urgent = due.tone === 'danger' || due.tone === 'warning'
  return (
    <span
      className={`inline-flex items-center gap-1 text-[12.5px] font-medium whitespace-nowrap ${
        DUE_TONE_STYLES[due.tone] ?? DUE_TONE_STYLES.default
      }`}
    >
      {(icon || urgent) && <Icon name={due.tone === 'danger' ? 'alert' : 'calendar'} size={13} stroke={2} />}
      {due.text}
    </span>
  )
}

export function Tag({ children }) {
  return (
    <span className="inline-flex h-5 items-center rounded-[5px] bg-surface-3 px-1.5 text-[12px] text-ink-2">
      {children}
    </span>
  )
}

export function Count({ children, tone = 'neutral' }) {
  return (
    <span
      className={`inline-grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11.5px] font-semibold tabular-nums ${
        tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-surface-3 text-ink-2'
      }`}
    >
      {children}
    </span>
  )
}

export function ProgressBar({ percent, label }) {
  return (
    <span
      className="block h-1.5 overflow-hidden rounded-full bg-surface-3"
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <span
        className="block h-full rounded-full bg-st-done transition-[width] duration-500"
        style={{ width: `${percent}%` }}
      />
    </span>
  )
}

/**
 * FlowBar — tapşırıqların mərhələlər üzrə bölgüsü (bir zolaqda).
 * counts: { todo: 3, in_progress: 2, ... }
 */
export function FlowBar({ counts = {}, height = 10, label = 'Mərhələlər üzrə bölgü' }) {
  const total = TASK_STATUSES.reduce((sum, s) => sum + (counts[s.value] ?? 0), 0)
  const summary = TASK_STATUSES.map((s) => `${s.label}: ${counts[s.value] ?? 0}`).join(', ')

  return (
    <div className="flex w-full gap-0.75" style={{ height }} role="img" aria-label={`${label}. ${summary}`}>
      {total === 0 ? (
        <span className="h-full flex-1 rounded-full bg-surface-3" />
      ) : (
        TASK_STATUSES.map((s) => {
          const n = counts[s.value] ?? 0
          if (!n) return null
          return (
            <span
              key={s.value}
              className={`h-full rounded-[3px] transition-[flex-grow] duration-500 first:rounded-l-full last:rounded-r-full ${
                statusStyle(s.value).dot
              }`}
              style={{ flexGrow: n, flexBasis: 0, minWidth: 6 }}
            />
          )
        })
      )}
    </div>
  )
}