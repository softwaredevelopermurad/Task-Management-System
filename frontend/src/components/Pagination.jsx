/**
 * components/Pagination.jsx — backend-in meta obyekti ilə işləyir
 * meta: { page, totalPages, total, hasNextPage, hasPrevPage }
 */
import Icon from './Icon'

export default function Pagination({ meta, onChange, disabled }) {
  if (!meta || meta.totalPages <= 1) return null

  return (
    <nav className="mt-5 flex items-center justify-center gap-3.5" aria-label="Səhifələr">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => onChange(meta.page - 1)}
        disabled={disabled || !meta.hasPrevPage}
      >
        <Icon name="chevronLeft" size={16} /> Əvvəlki
      </button>
      <span className="text-sm font-medium">
        {meta.page} / {meta.totalPages} <span className="text-ink-2">· {meta.total} nəticə</span>
      </span>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => onChange(meta.page + 1)}
        disabled={disabled || !meta.hasNextPage}
      >
        Növbəti <Icon name="chevronRight" size={16} />
      </button>
    </nav>
  )
}