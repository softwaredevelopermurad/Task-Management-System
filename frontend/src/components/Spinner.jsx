/**
 * components/Spinner.jsx — yükləmə göstəriciləri
 * Skeleton — məzmun yüklənərkən onun "forması": səhifə yerindən oynamır,
 * istifadəçi nəyin yükləndiyini (cədvəl, kartlar) əvvəlcədən görür.
 */
// Spinner — fırlanan dairə: border-r-transparent sağ tərəfi şəffaf edir, animate-spin fırladır.
// border-current — rəng valideynin mətn rəngidir (düymənin içində düymə rəngində olur).
export function Spinner({ size = 20, label = 'Yüklənir' }) {
  return (
    <span
      className="inline-block shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent opacity-80"
      style={{ width: size, height: size }}
      role="status"
      aria-label={label}
    />
  )
}

// PageLoader — səhifənin ortasında spinner + mətn.
export function PageLoader({ label = 'Yüklənir…' }) {
  return (
    <div className="grid min-h-[50vh] place-items-center content-center gap-3 text-ink-3" role="status">
      <Spinner size={24} label={label} />
      <span className="text-[13.5px]">{label}</span>
    </div>
  )
}

/* ---------------- Skeleton ---------------- */

// Skeleton — boz "yer tutucu". "skeleton" klassı (CSS-də) parıldama verir, ölçünü className təyin edir.
export function Skeleton({ className = '' }) {
  return <span className={`skeleton block ${className}`} aria-hidden="true" />
}

/** Sətirlərdən ibarət siyahı (cədvəl, tapşırıqlar) */
export function SkeletonRows({ rows = 6 }) {
  return (
    <div className="grid" role="status" aria-label="Yüklənir">
      {/* Array.from({ length: 6 }, fn) — 6 elementli massiv; "_" — istifadə olunmayan dəyər, i — indeks */}
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line px-4 py-3.5 last:border-b-0">
          <Skeleton className="h-4 flex-2" />
          <Skeleton className="h-4 flex-1 max-sm:hidden" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="size-6 rounded-full" />
        </div>
      ))}
    </div>
  )
}

/** Kart şəbəkəsi (layihələr) */
export function SkeletonCards({ count = 6 }) {
  return (
    <div
      className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-3"
      role="status"
      aria-label="Yüklənir"
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="grid gap-3 rounded-panel border border-line p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-card" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/3" />
        </div>
      ))}
    </div>
  )
}