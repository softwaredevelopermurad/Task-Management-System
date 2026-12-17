/**
 * components/Page.jsx — səhifə karkası
 *
 *   <Page width="wide">
 *     <PageHeader title="Layihələr" subtitle="..." actions={<button>...</button>} />
 *     <Tabs value={tab} onChange={setTab} items={[{ value: 'board', label: 'Lövhə', icon: 'board' }]} />
 *     ...
 *   </Page>
 */
import Icon from './Icon'

const WIDTHS = {
  normal: 'max-w-290',
  wide: 'max-w-[1560px]',
  narrow: 'max-w-220',
}

export function Page({ width = 'normal', children }) {
  return (
    // grid-cols-[minmax(0,1fr)] — enli məzmun (Kanban) səhifəni ekrandan çıxarmasın
    <div
      className={`mx-auto grid w-full grid-cols-[minmax(0,1fr)] content-start gap-6 px-[clamp(16px,3.2vw,40px)] pt-[clamp(20px,3vw,36px)] pb-16 ${WIDTHS[width]}`}
    >
      {children}
    </div>
  )
}

/**
 * leading  — başlığın solunda (məs. layihə nişanı)
 * meta     — başlığın altında, alt-başlıqdan əvvəl (nişanlar və s.)
 */
export function PageHeader({ title, subtitle, actions, leading, meta }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 flex-[1_1_420px] items-start gap-3.5">
        {leading}
        <div className="grid min-w-0 gap-1.5">
          <h1 className="text-[clamp(24px,2.6vw,30px)] leading-[1.15] font-bold tracking-tight wrap-anywhere">
            {title}
          </h1>
          {meta && <div className="flex flex-wrap items-center gap-2">{meta}</div>}
          {subtitle && <div className="max-w-[68ch] text-[14.5px] whitespace-pre-line text-ink-2">{subtitle}</div>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

export function SectionTitle({ children, as: Tag = 'h2', action }) {
  return (
    <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
      <Tag className="flex items-center gap-2 font-sans text-[15px] font-semibold tracking-[-0.005em]">{children}</Tag>
      {action}
    </div>
  )
}

/** Filtr və axtarış sətri */
export function Toolbar({ children }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>
}

/**
 * Alt xətli tablar — səhifə daxilində görünüşlər arasında keçid.
 * Alt xətt border ilə yox, inset kölgə ilə çəkilir: aktiv tabın xətti onun üstünə düşür
 * və konteynerdə şaquli scroll yaranmır. Dar ekranda tablar yana sürüşür (scrollbar gizli).
 */
export function Tabs({ items, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="-mb-2 flex gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--c-line)] scrollbar-hidden">
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={`relative inline-flex min-h-10 shrink-0 items-center gap-2 border-b-2 px-2.5 text-[14px] font-medium whitespace-nowrap transition-colors ${
              active ? 'border-ink text-ink' : 'border-transparent text-ink-2 hover:text-ink'
            }`}
          >
            {item.icon && <Icon name={item.icon} size={16} />}
            {item.label}
            {item.count != null && (
              <span className="rounded-full bg-surface-3 px-1.5 text-[11.5px] font-semibold text-ink-2 tabular-nums">
                {item.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}