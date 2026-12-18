/**
 * components/ErrorBoundary.jsx
 * ------------------------------------------------------------
 * Hər hansı komponentdə gözlənilməz xəta olsa, bütün tətbiq "ağ ekrana"
 * dönmür — istifadəçi səliqəli xəbərdarlıq və "Yenidən yüklə" düyməsi görür.
 *
 * İki yerdə istifadə olunur:
 *   App.jsx    — bütün tətbiqi qoruyur
 *   Layout.jsx — yalnız səhifə hissəsini qoruyur (yan menyu işləməyə davam edir)
 *
 * resetKey dəyişəndə (məs. başqa səhifəyə keçəndə) xəta ekranı özü bağlanır.
 */
// Error boundary yalnız class komponent ola bilər — React-da bunun hook versiyası yoxdur.
import { Component } from 'react'
import { Link } from 'react-router'
import Icon from './Icon'

// Yeni versiya yayımlanandan sonra köhnə JS faylları serverdə tapılmaya bilər
// Lazy yüklənən səhifənin faylı tapılmayanda brauzerlər bu mətnlərdən birini verir
// (Chrome, Safari, Firefox hərəsi bir cür yazır). Sondakı "i" — böyük-kiçik hərfə fərq qoyulmur.
const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|Failed to fetch dynamically/i

// ─────────────────────────────────────────────────────────────
// ErrorScreen — xəta ekranı.
//   isChunkError — yeni versiya çıxıb (köhnə fayl tapılmır) → vurğu rəngli "yenilə" mesajı;
//                  əks halda qırmızı "Bu səhifə açılmadı"
//   compact      — Layout-un içində (yalnız məzmun hissəsi), yoxsa tam ekran
// role="alert" — ekran oxuyucu mesajı dərhal oxuyur.
// ─────────────────────────────────────────────────────────────
function ErrorScreen({ isChunkError, compact }) {
  return (
    <div className={`grid place-items-center p-6 ${compact ? 'min-h-[70vh]' : 'min-h-dvh bg-paper'}`} role="alert">
      <div className="grid max-w-105 justify-items-center gap-3 text-center">
        <span
          className={`mb-1 grid size-14 place-items-center rounded-full ${isChunkError ? 'bg-accent-soft text-accent' : 'bg-danger-soft text-danger'
            }`}
        >
          <Icon name={isChunkError ? 'refresh' : 'alert'} size={26} />
        </span>
        <h1 className="text-[24px] font-bold tracking-[-0.02em]">
          {isChunkError ? 'Tətbiqin yeni versiyası var' : 'Bu səhifə açılmadı'}
        </h1>
        <p className="text-ink-2">
          {isChunkError
            ? 'Davam etmək üçün səhifəni yeniləyin. Məlumatlarınız serverdə qorunur.'
            : 'Gözlənilməz xəta baş verdi. Səhifəni yeniləyin — məlumatlarınız serverdə qorunur.'}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {/* window.location.reload() — səhifəni tam yeniləyir, yeni JS faylları yüklənir */}
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            <Icon name="refresh" size={16} /> Səhifəni yenilə
          </button>
          <Link to="/" className="btn btn-ghost">
            Ana səhifə
          </Link>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// ErrorBoundary — necə işləyir:
//   1) Övlad komponent render zamanı xəta atır
//   2) React getDerivedStateFromError-u çağırır → state.error dolur
//   3) render() children əvəzinə ErrorScreen göstərir
// Diqqət: hadisə (onClick) və async koddakı xətaları tutmur — onlar üçün try/catch lazımdır.
// ─────────────────────────────────────────────────────────────
export class ErrorBoundary extends Component {
  // Class field sintaksisi — constructor yazmadan ilkin state. resetKey-in ilkin dəyəri yadda saxlanılır.
  state = { error: null, resetKey: this.props.resetKey }

  // Övlad xəta atanda çağırılır. Qaytarılan obyekt state-ə yazılır → növbəti render-də xəta ekranı.
  static getDerivedStateFromError(error) {
    return { error }
  }

  // resetKey dəyişibsə (başqa səhifəyə keçid) — xətanı unut, səhifəni yenidən göstər
  // Hər render-dən əvvəl çağırılır. null qaytarmaq — "state dəyişmir" deməkdir.
  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey }
    return null
  }

  // Xəta tutulandan sonra çağırılır — loglamaq üçün. info.componentStack — xətanın hansı
  // komponentlərin içində baş verdiyini göstərir.
  componentDidCatch(error, info) {
    // Production-da bura Sentry və s. qoşula bilər
    console.error('UI error:', error, info.componentStack)
  }

  // Xəta varsa — xəta ekranı, yoxdursa — adi məzmun (children).
  render() {
    const { error } = this.state
    if (error) {
      // error?.message ?? '' — message yoxdursa boş mətn yoxlanılır, test xəta vermir.
      return <ErrorScreen isChunkError={CHUNK_ERROR.test(error?.message ?? '')} compact={this.props.compact} />
    }
    return this.props.children
  }
}