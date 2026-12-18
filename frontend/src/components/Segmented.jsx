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

// ─────────────────────────────────────────────────────────────
// Segmented — props: options, value, onChange, label, iconOnly, size ("md" | "sm").
// role="radiogroup" — ekran oxuyucu bunu "bir seçim" qrupu kimi oxuyur.
// ─────────────────────────────────────────────────────────────
export default function Segmented({ options, value, onChange, label, iconOnly = false, size = 'md' }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex shrink-0 rounded-[9px] bg-surface-3 p-0.75"
    >
      {options.map((option) => {
        // role="radio" + aria-checked — hər düymə qrupun bir variantıdır.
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
            className={`inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-[background-color,color,box-shadow] ${iconOnly
                ? size === 'sm'
                  ? 'size-7'
                  : 'size-8'
                : size === 'sm'
                  ? 'min-h-7 px-2 text-[12.5px]'
                  : 'min-h-8 px-3 text-[13.5px]'
              } ${active ? 'bg-surface text-ink shadow-card' : 'text-ink-2 hover:text-ink'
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

// KEY — localStorage açarı. listeners — tema dəyişəndə xəbər veriləcək funksiyalar (abunəçilər).
const KEY = 'taskflow-theme'
const listeners = new Set()

// Saxlanmış temanı oxu. try/catch — bəzi hallarda (gizli rejim, bloklanmış saxlama) localStorage xəta atır.
function read() {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

// Temanı tətbiq et: <html data-theme="dark">. "system" — atribut silinir, CSS sistemin seçiminə baxır.
function apply(theme) {
  const root = document.documentElement
  if (theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)
}

// Modul yüklənən kimi tətbiq et — ilk render-dən əvvəl, "yanıb-sönmə" olmasın
// typeof document — server mühitində (SSR, testlər) document olmur, xəta verməsin.
if (typeof document !== 'undefined') apply(read())

// current — cari tema modul səviyyəsində saxlanılır: bütün ThemeSwitch-lər eyni dəyəri görür.
let current = typeof window !== 'undefined' ? read() : 'system'

// useSyncExternalStore — React-dan kənarda saxlanan dəyərə (current) abunə olmaq üçün hook:
//   1) subscribe — abunəçini əlavə edir və silmək üçün funksiya qaytarır
//   2) getSnapshot — cari dəyər
//   3) getServerSnapshot — server render üçün dəyər
function useTheme() {
  const theme = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => current,
    () => 'system',
  )

  // setTheme — temanı dəyiş: yadda saxla, tətbiq et və bütün abunəçilərə xəbər ver.
  // Beləcə menyudakı və Profil səhifəsindəki ThemeSwitch-lər eyni anda yenilənir.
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

// Tema variantları (ikonlu).
const OPTIONS = [
  { value: 'system', label: 'Sistem teması', icon: 'monitor' },
  { value: 'light', label: 'İşıqlı tema', icon: 'sun' },
  { value: 'dark', label: 'Qaranlıq tema', icon: 'moon' },
]

// ThemeSwitch — Segmented-in kiçik, yalnız ikonlu variantı.
export function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  return <Segmented label="Tema" options={OPTIONS} value={theme} onChange={setTheme} iconOnly size="sm" />
}