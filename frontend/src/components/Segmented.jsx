/**
 * components/Segmented.jsx — bir-birinin yerinə seçilən düymələr qrupu
 *
 *   <Segmented
 *     value={status}
 *     onChange={setStatus}
 *     options={[{ value: 'active', label: 'Aktiv' }, { value: 'archived', label: 'Arxiv', icon: 'archive' }]}
 *   />
 *
 * iconOnly — yalnız ikonlar (ad tooltip və aria-label-də qalır)
 *
 * ThemeSwitch — Sistem / İşıqlı / Qaranlıq tema seçimi (eyni komponent üzərində).
 * Seçim localStorage-da saxlanılır və <html data-theme="..."> atributu ilə tətbiq olunur.
 */
import { useCallback, useSyncExternalStore } from 'react'
import Icon from './Icon'

export default function Segmented({ options, value, onChange, label, iconOnly = false, size = 'md' }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex shrink-0 rounded-[9px] bg-surface-3 p-0.75"
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={iconOnly ? option.label : undefined}
            title={iconOnly ? option.label : undefined}
            onClick={() => onChange(option.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-[background-color,color,box-shadow] ${
              iconOnly
                ? size === 'sm'
                  ? 'size-7'
                  : 'size-8'
                : size === 'sm'
                  ? 'min-h-7 px-2 text-[12.5px]'
                  : 'min-h-8 px-3 text-[13.5px]'
            } ${
              active ? 'bg-surface text-ink shadow-card' : 'text-ink-2 hover:text-ink'
            }`}
          >
            {option.icon && <Icon name={option.icon} size={size === 'sm' ? 15 : 16} />}
            {!iconOnly && option.label}
          </button>
        )
      })}
    </div>
  )
}

/* ---------------- Tema seçimi ---------------- */

const KEY = 'taskflow-theme'
const listeners = new Set()

function read() {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

function apply(theme) {
  const root = document.documentElement
  if (theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)
}

// Modul yüklənən kimi tətbiq et — ilk render-dən əvvəl, "yanıb-sönmə" olmasın
if (typeof document !== 'undefined') apply(read())

let current = typeof window !== 'undefined' ? read() : 'system'

function useTheme() {
  const theme = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => current,
    () => 'system',
  )

  const setTheme = useCallback((next) => {
    current = next
    try {
      if (next === 'system') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, next)
    } catch {
      // gizli rejim və s. — seçim yalnız bu sessiyada qalır
    }
    apply(next)
    listeners.forEach((cb) => cb())
  }, [])

  return { theme, setTheme }
}

const OPTIONS = [
  { value: 'system', label: 'Sistem teması', icon: 'monitor' },
  { value: 'light', label: 'İşıqlı tema', icon: 'sun' },
  { value: 'dark', label: 'Qaranlıq tema', icon: 'moon' },
]

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  return <Segmented label="Tema" options={OPTIONS} value={theme} onChange={setTheme} iconOnly size="sm" />
}