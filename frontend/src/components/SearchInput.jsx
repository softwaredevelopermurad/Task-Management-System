/**
 * components/SearchInput.jsx — ikonlu axtarış sahəsi
 * "/" düyməsi ilə fokuslanır (yazı yazılan sahədə deyilsə).
 */
import { useEffect, useRef } from 'react'
import Icon from './Icon'

// ─────────────────────────────────────────────────────────────
// SearchInput — props: value, onChange(mətn), placeholder, label (ekran oxuyucu üçün), hotkey ("/" qısayolu).
// ─────────────────────────────────────────────────────────────
export default function SearchInput({ value, onChange, placeholder = 'Axtar…', label, hotkey = true }) {
  const ref = useRef(null)

  // Qlobal "/" qısayolu: səhifənin istənilən yerində "/" basanda axtarış sahəsi fokuslanır.
  useEffect(() => {
    if (!hotkey) return
    const onKey = (e) => {
      // Yalnız təmiz "/" (Ctrl, Cmd, Alt olmadan).
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      // İstifadəçi artıq nəsə yazırsa (input, textarea, select, contenteditable) — "/" adi simvoldur, toxunmuruq.
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return
      // Açıq pəncərə varsa — arxadakı səhifənin axtarışına fokus verilmir.
      if (document.querySelector('dialog[open]')) return
      // "/" simvolu sahəyə yazılmasın.
      e.preventDefault()
      ref.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    // Cleanup: komponent silinəndə dinləyici də silinir.
    return () => document.removeEventListener('keydown', onKey)
  }, [hotkey])

  return (
    // label bütün bloku əhatə edir — ikona klik də input-u fokuslayır.
    <label className="group relative flex min-w-0 flex-[1_1_240px] items-center sm:max-w-90">
      <Icon name="search" size={16} className="pointer-events-none absolute left-3 text-ink-3" />
      <input
        ref={ref}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // Esc — mətni təmizlə. stopPropagation — Esc Modal-ı bağlamasın. Mətn boşdursa Esc adi işləyir.
          if (e.key === 'Escape' && value) {
            e.stopPropagation()
            onChange('')
          }
        }}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="pr-9 pl-9"
      />
      {/* "/" ipucu — sahə boş və fokusda deyilsə göstərilir (group-focus-within:hidden) */}
      {hotkey && !value && (
        <kbd className="kbd pointer-events-none absolute right-2.5 max-sm:hidden group-focus-within:hidden" aria-hidden="true">
          /
        </kbd>
      )}
    </label>
  )
}