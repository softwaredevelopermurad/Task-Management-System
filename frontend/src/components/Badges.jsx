/**
 * components/Badges.jsx — kiçik vizual hissələr:
 * status / prioritet / rol nişanları, son tarix, teq, say,
 * progress zolağı və FlowBar (mərhələlər üzrə bölgü)
 */
// Rəng klassları, etiketlər və status siyahısı — utils/constants.js-dən.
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

// StatusDot — statusun rəngli dairəsi. statusStyle(status).dot → məs. "bg-st-progress".
// aria-hidden — sırf bəzəkdir, statusun adı adətən yanında yazılır.
export function StatusDot({ status, className = '' }) {
  return <span className={`size-2 shrink-0 rounded-full ${statusStyle(status).dot} ${className}`} aria-hidden="true" />
}

// StatusBadge — nöqtə + statusun adı. Ad tapılmasa (naməlum status) dəyərin özü göstərilir.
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
  // level — neçə zolaq dolu olsun (1–4), color — Tailwind rəng klassı (məs. "text-danger").
  const { level, color } = priorityStyle(priority)
  const label = PRIORITY_LABEL[priority] ?? priority
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap ${color}`}
      title={compact ? `Prioritet: ${label}` : undefined}
    >
      <span className="flex h-3 items-end gap-0.5" aria-hidden="true">
        {/* 4 zolaq; i-ci zolağın hündürlüyü i × 25% (25, 50, 75, 100%) — pilləkən kimi. */}
        {/* level-ə qədər olanlar tam rəngli, qalanları solğun (opacity-20). bg-current — mətnin rəngi. */}
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`w-0.75 rounded-[1px] ${i <= level ? 'bg-current' : 'bg-current opacity-20'}`}
            style={{ height: `${i * 25}%` }}
          />
        ))}
      </span>
      {/* compact-da ad ekranda görünmür, amma ekran oxuyucu üçün sr-only ilə yazılır */}
      {compact ? <span className="sr-only">Prioritet: {label}</span> : label}
    </span>
  )
}

// RoleBadge — layihədəki rol nişanı (Sahib, Menecer, Üzv, Admin). Rol yoxdursa heç nə çəkilmir.
// ROLE_STYLES-də belə rol yoxdursa "member" üslubu işlədilir.
export function RoleBadge({ role }) {
  if (!role) return null
  return <span className={`badge ${ROLE_STYLES[role] ?? ROLE_STYLES.member}`}>{PROJECT_ROLES[role] ?? role}</span>
}

/** due — utils/format.js → describeDue() nəticəsi: { text, tone } */
export function DueDate({ due, icon = false }) {
  if (!due) return null
  // urgent — gecikib və ya son tarix bu gün/sabahdır. Bu hallarda ikon həmişə göstərilir.
  const urgent = due.tone === 'danger' || due.tone === 'warning'
  return (
    <span
      className={`inline-flex items-center gap-1 text-[12.5px] font-medium whitespace-nowrap ${DUE_TONE_STYLES[due.tone] ?? DUE_TONE_STYLES.default
        }`}
    >
      {/* Gecikibsə "alert" (üçbucaq) ikonu, yoxsa təqvim */}
      {(icon || urgent) && <Icon name={due.tone === 'danger' ? 'alert' : 'calendar'} size={13} stroke={2} />}
      {due.text}
    </span>
  )
}

// Tag — tapşırığın teqi üçün kiçik boz nişan.
export function Tag({ children }) {
  return (
    <span className="inline-flex h-5 items-center rounded-[5px] bg-surface-3 px-1.5 text-[12px] text-ink-2">
      {children}
    </span>
  )
}

// Count — say nişanı (məs. sütundakı tapşırıq sayı). tone="danger" — qırmızı.
// tabular-nums — bütün rəqəmlər eyni endədir, say dəyişəndə nişan "atılmır".
export function Count({ children, tone = 'neutral' }) {
  return (
    <span
      className={`inline-grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11.5px] font-semibold tabular-nums ${tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-surface-3 text-ink-2'
        }`}
    >
      {children}
    </span>
  )
}

// ProgressBar — faiz zolağı. role="progressbar" və aria-value* atributları dəyəri ekran
// oxuyucuya bildirir. Daxili zolağın eni = percent%; transition — faiz dəyişəndə yavaşca uzanır.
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
  // total — bütün statuslardakı tapşırıqların cəmi. reduce massivi bir dəyərə "yığır":
  // 0-dan başlayır və hər statusun sayını əlavə edir.
  const total = TASK_STATUSES.reduce((sum, s) => sum + (counts[s.value] ?? 0), 0)
  // summary — ekran oxuyucu üçün mətn: "Ediləcək: 3, İcrada: 2, ..."
  const summary = TASK_STATUSES.map((s) => `${s.label}: ${counts[s.value] ?? 0}`).join(', ')

  // role="img" + aria-label — zolaq ekran oxuyucuya mətnli şəkil kimi təqdim olunur.
  return (
    <div className="flex w-full gap-0.75" style={{ height }} role="img" aria-label={`${label}. ${summary}`}>
      {/* Heç tapşırıq yoxdursa — bütöv boz zolaq; varsa — statuslar üzrə hissələr */}
      {total === 0 ? (
        <span className="h-full flex-1 rounded-full bg-surface-3" />
      ) : (
        // Hər status bir hissədir. flexGrow: n — hissənin eni sayla mütənasibdir (3 və 1 → 75% və 25%).
        // flexBasis: 0 — en yalnız flexGrow-a görə bölünür. minWidth: 6 — 1 tapşırıq da görünsün.
        // first: / last: — yalnız ilk və son hissənin xarici kənarları tam yumrulanır.
        TASK_STATUSES.map((s) => {
          const n = counts[s.value] ?? 0
          // Sayı 0 olan status çəkilmir.
          if (!n) return null
          return (
            <span
              key={s.value}
              className={`h-full rounded-[3px] transition-[flex-grow] duration-500 first:rounded-l-full last:rounded-r-full ${statusStyle(s.value).dot
                }`}
              style={{ flexGrow: n, flexBasis: 0, minWidth: 6 }}
            />
          )
        })
      )}
    </div>
  )
}