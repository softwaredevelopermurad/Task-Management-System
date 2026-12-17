/**
 * components/SearchInput.jsx — ikonlu axtarış sahəsi
 * "/" düyməsi ilə fokuslanır (yazı yazılan sahədə deyilsə).
 */
import { useEffect, useRef } from 'react'
import Icon from './Icon'

export default function SearchInput({ value, onChange, placeholder = 'Axtar…', label, hotkey = true }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!hotkey) return
    const onKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return
      if (document.querySelector('dialog[open]')) return
      e.preventDefault()
      ref.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [hotkey])

  return (
    <label className="group relative flex min-w-0 flex-[1_1_240px] items-center sm:max-w-90">
      <Icon name="search" size={16} className="pointer-events-none absolute left-3 text-ink-3" />
      <input
        ref={ref}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.stopPropagation()
            onChange('')
          }
        }}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="pr-9 pl-9"
      />
      {hotkey && !value && (
        <kbd className="kbd pointer-events-none absolute right-2.5 max-sm:hidden group-focus-within:hidden" aria-hidden="true">
          /
        </kbd>
      )}
    </label>
  )
}