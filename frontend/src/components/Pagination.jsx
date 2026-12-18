/**
 * components/Pagination.jsx — backend-in meta obyekti ilə işləyir
 * meta: { page, limit, totalPages, total, hasNextPage, hasPrevPage }
 */
import Icon from './Icon'

// Props: meta (serverdən), onChange(yeniSəhifə), disabled (yüklənərkən düymələr bloklanır).
export default function Pagination({ meta, onChange, disabled }) {
  // Data yoxdursa və ya cəmi bir səhifədirsə — səhifələmə göstərilmir.
  if (!meta || meta.totalPages <= 1) return null

  // from–to — göstərilən elementlərin aralığı (məs. 21–40). Son səhifədə to cəmdən böyük olmasın — Math.min.
  const from = meta.limit ? (meta.page - 1) * meta.limit + 1 : null
  const to = meta.limit ? Math.min(meta.page * meta.limit, meta.total) : null

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 pt-1" aria-label="Səhifələr">
      <p className="text-[13.5px] text-ink-2 tabular-nums">
        {/* limit məlumdursa "21–40 / 135", yoxsa "Səhifə 2 / 7" */}
        {from ? (
          <>
            <span className="font-medium text-ink">
              {from}–{to}
            </span>{' '}
            / {meta.total}
          </>
        ) : (
          <>
            Səhifə <span className="font-medium text-ink">{meta.page}</span> / {meta.totalPages}
          </>
        )}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onChange(meta.page - 1)}
          disabled={disabled || !meta.hasPrevPage}
        >
          <Icon name="chevronLeft" size={16} /> Əvvəlki
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onChange(meta.page + 1)}
          disabled={disabled || !meta.hasNextPage}
        >
          Növbəti <Icon name="chevronRight" size={16} />
        </button>
      </div>
    </nav>
  )
}