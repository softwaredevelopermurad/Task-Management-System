/**
 * components/Page.jsx — səhifə karkası
 *
 *   <Page width="wide">
 *     <PageHeader title="Layihələr" subtitle="..." actions={<button>...</button>} />
 *     ...
 *   </Page>
 */

const WIDTHS = {
  normal: 'max-w-[1180px]',
  wide: 'max-w-[1500px]',
  narrow: 'max-w-[720px]',
}

export function Page({ width = 'normal', children }) {
  return (
    // grid-cols-[minmax(0,1fr)] — enli məzmun (Kanban) səhifəni ekrandan çıxarmasın
    <div
      className={`mx-auto grid w-full grid-cols-[minmax(0,1fr)] content-start gap-5 px-[clamp(14px,3vw,32px)] pt-7 pb-12 ${WIDTHS[width]}`}
    >
      {children}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-5 gap-y-3.5">
      <div className="grid min-w-0 gap-1">
        <h1 className="flex flex-wrap items-center gap-2 text-[clamp(22px,3vw,28px)] leading-tight font-semibold tracking-tight">
          {title}
        </h1>
        {subtitle && <div className="max-w-[75ch] whitespace-pre-line text-ink-2">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

export function SectionTitle({ children, as: Tag = 'h2' }) {
  return <Tag className="mb-3.5 flex items-center gap-2 text-[15.5px] font-semibold">{children}</Tag>
}

/** Filtr və axtarış sətri */
export function Toolbar({ children }) {
  return <div className="flex flex-wrap items-center gap-2.5">{children}</div>
}