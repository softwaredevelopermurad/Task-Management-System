/**
 * components/Modal.jsx
 * ------------------------------------------------------------
 * Brauzerin öz <dialog> elementi üzərində: Esc ilə bağlanır, fokus
 * pəncərənin içində qalır, arxa fon kliklənəndə bağlanır.
 * Telefonda (640px-dən dar) aşağıdan açılan "sheet" kimi görünür.
 *
 *   actions       — başlıqda, "bağla" düyməsinin solunda (məs. Redaktə / Sil)
 *   bodyClassName — gövdənin düzülüşünü dəyişmək üçün (default: p-5 grid gap-4)
 */
// useRef — <dialog> DOM elementinə istinad; useId — başlıq üçün unikal id (aria-labelledby).
import { useEffect, useId, useRef } from 'react'
import Icon from './Icon'

// Pəncərənin eni. sm: — yalnız 640px-dən genişdə; telefonda pəncərə tam endədir.
// min(440px, calc(100vw - 32px)) — 440px, amma ekranın kənarlarında 16px boşluq qalsın.
const SIZES = {
  sm: 'sm:w-[min(440px,calc(100vw-32px))]',
  md: 'sm:w-[min(560px,calc(100vw-32px))]',
  lg: 'sm:w-[min(720px,calc(100vw-32px))]',
  xl: 'sm:w-[min(980px,calc(100vw-32px))]',
}

// ─────────────────────────────────────────────────────────────
// Modal — props:
//   open, onClose — açıq/bağlı və bağlama funksiyası
//   title         — başlıq (mətn və ya JSX)
//   children      — gövdə; footer — alt panel (istəyə bağlı)
//   actions       — başlıqdakı əlavə düymələr
//   size          — sm | md | lg | xl
//   busy          — əməliyyat gedir: pəncərəni bağlamaq olmaz
// ─────────────────────────────────────────────────────────────
export default function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  actions,
  size = 'md',
  busy = false,
  bodyClassName = 'grid gap-4 p-5',
}) {
  const dialogRef = useRef(null)
  const titleId = useId()

  // open dəyişəndə: açılırsa — showModal(), bağlanırsa (cleanup) — close().
  // showModal() — brauzerin modal rejimi: arxa fon (::backdrop), Esc, fokus pəncərənin içində qalır.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog) return
    // Artıq açıq dialoqda showModal() xəta verə bilər — ona görə əvvəl yoxlanılır.
    if (!dialog.open) dialog.showModal()
    // showModal() fokusu ilk düyməyə ("Bağla") verir — formanın ilk sahəsinə qaytarırıq
    dialog.querySelector('[data-autofocus]')?.focus()
    // modal-open — CSS-də body-nin scroll-unu bloklayır.
    document.body.classList.add('modal-open')
    return () => {
      if (dialog.open) dialog.close()
      // İç-içə pəncərələrdən biri bağlananda digəri hələ açıqdırsa, scroll kilidi qalsın
      if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open')
    }
  }, [open])

  // Bağlıdırsa heç nə render olunmur. Bu sətir useEffect-dən SONRA gəlir — hook-lar şərtsiz çağırılmalıdır.
  if (!open) return null

  // Bağlamaq istəyi: əməliyyat gedirsə (busy) nəzərə alınmır.
  const requestClose = () => {
    if (!busy) onClose?.()
  }

  return (
    // backdrop: — ::backdrop (arxa fon) üçün üslublar; open: — dialog açıq olanda.
    // max-sm: — telefonda aşağıdan açılan "sheet"; sm: — böyük ekranda ortada pəncərə.
    <dialog
      ref={dialogRef}
      className={`m-auto max-h-[calc(100dvh-32px)] w-full max-w-none overflow-hidden border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-[rgb(8_14_13/50%)] backdrop:backdrop-blur-[3px] open:backdrop:animate-fade max-sm:mb-0 max-sm:max-h-[92dvh] max-sm:rounded-t-[20px] max-sm:border-b-0 max-sm:open:animate-sheet sm:rounded-panel sm:open:animate-pop ${SIZES[size]}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // onCancel — brauzer Esc basılanda çağırır.
        e.preventDefault() // Esc — bağlamağı özümüz idarə edirik
        e.stopPropagation() // iç-içə pəncərələrdə yalnız ən üstdəki bağlansın
        requestClose()
      }}
      onClick={(e) => {
        // Klik dialoqun özünə düşübsə (içindəki məzmuna yox) — deməli arxa fona (::backdrop) klikdir.
        if (e.target === dialogRef.current) requestClose() // arxa fona klik
      }}
    >
      <div className="flex max-h-[inherit] flex-col">
        {/* Telefonda "tutacaq" — bunun sheet olduğunu göstərir */}
        <span className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-line-strong sm:hidden" aria-hidden="true" />
        {/* Başlıq: solda ad, sağda actions və "Bağla" */}
        <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-line py-2.5 pr-3 pl-5">
          {/* id={titleId} — dialog aria-labelledby ilə bu başlığa bağlanır */}
          <h2 id={titleId} className="min-w-0 truncate text-[16px] font-semibold tracking-[-0.01em]">
            {title}
          </h2>
          <div className="flex items-center gap-1">
            {actions}
            <button type="button" className="icon-btn" onClick={requestClose} aria-label="Bağla" disabled={busy}>
              <Icon name="x" />
            </button>
          </div>
        </header>
        {/* Gövdə uzun olanda öz daxilində scroll olur; overscroll-contain — scroll arxadakı səhifəyə keçməsin */}
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-thin ${bodyClassName}`}>
          {children}
        </div>
        {/* Alt panel (istəyə bağlı); telefonda iPhone-un "home" zolağına yer saxlanılır */}
        {footer && (
          <footer className="flex shrink-0 justify-end gap-2 border-t border-line bg-surface-2 px-5 py-3 max-sm:pb-[max(12px,env(safe-area-inset-bottom))]">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  )
}