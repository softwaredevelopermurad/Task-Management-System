/**
 * components/Spinner.jsx — yükləmə göstəriciləri
 */
export function Spinner({ size = 20, label = 'Yüklənir' }) {
  return (
    <span
      className="inline-block shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent opacity-75"
      style={{ width: size, height: size }}
      role="status"
      aria-label={label}
    />
  )
}

export function PageLoader({ label = 'Yüklənir…' }) {
  return (
    <div className="grid min-h-[50vh] place-items-center content-center gap-3 text-ink-2">
      <Spinner size={28} />
      <span>{label}</span>
    </div>
  )
}