/**
 * components/Modal.jsx
 * ------------------------------------------------------------
 * Brauzerin öz <dialog> elementi üzərində: Esc ilə bağlanır, fokus
 * pəncərənin içində qalır, arxa fon kliklənəndə bağlanır.
 */
import { useEffect, useId, useRef } from 'react'
import Icon from './Icon'

const SIZES = {
  sm: 'w-[min(420px,calc(100vw-24px))]',
  md: 'w-[min(560px,calc(100vw-24px))]',
  lg: 'w-[min(760px,calc(100vw-24px))]',
}

export default function Modal({ open, onClose, title, children, footer, size = 'md', busy = false }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog) return
    if (!dialog.open) dialog.showModal()
    document.body.classList.add('modal-open')
    return () => {
      document.body.classList.remove('modal-open')
      if (dialog.open) dialog.close()
    }
  }, [open])

  if (!open) return null

  const requestClose = () => {
    if (!busy) onClose?.()
  }

  return (
    <dialog
      ref={dialogRef}
      // m-auto: Tailwind bütün margin-ləri sıfırlayır, pəncərəni mərkəzə qaytarırıq
      className={`m-auto max-h-[calc(100dvh-32px)] max-w-none overflow-hidden rounded-[14px] border border-line bg-surface p-0 text-ink shadow-pop open:animate-pop backdrop:bg-black/45 backdrop:backdrop-blur-[2px] ${SIZES[size]}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault() // Esc — bağlamağı özümüz idarə edirik
        e.stopPropagation() // iç-içə pəncərələrdə yalnız ən üstdəki bağlansın
        requestClose()
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) requestClose() // arxa fona klik
      }}
    >
      <div className="flex max-h-[calc(100dvh-34px)] flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-line py-3.5 pr-4 pl-5">
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
          <button type="button" className="icon-btn" onClick={requestClose} aria-label="Bağla" disabled={busy}>
            <Icon name="x" />
          </button>
        </header>
        <div className="grid gap-4 overflow-y-auto p-5">{children}</div>
        {footer && (
          <footer className="flex justify-end gap-2.5 border-t border-line bg-surface-2 px-5 py-3.5">{footer}</footer>
        )}
      </div>
    </dialog>
  )
}