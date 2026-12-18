/**
 * components/Toaster.jsx — ekranın küncündə bildirişlər
 * Siçan üstündə olanda bildiriş bağlanmır (oxumağa vaxt qalsın).
 */
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { dismissToast } from '../redux/uiSlice'
import Icon from './Icon'

// Hər növün ekranda qalma müddəti (ms). Xəta daha uzun qalır — oxumağa vaxt lazımdır.
const DURATION = { success: 3500, info: 4500, error: 7000 }

// Hər növ üçün ikon və rəng.
const TONE = {
  success: { icon: 'checkCircle', color: 'text-success' },
  info: { icon: 'info', color: 'text-accent' },
  error: { icon: 'alert', color: 'text-danger' },
}

// Toast — bir bildiriş. paused — siçan üstündədirsə taymer dayanır.
function Toast({ toast }) {
  const dispatch = useDispatch()
  const [paused, setPaused] = useState(false)
  const tone = TONE[toast.type] ?? TONE.info

  // Müddət bitəndə bildiriş silinir. paused olanda taymer qurulmur; siçan çıxanda effekt yenidən
  // işləyir və taymer tam müddətdən başlayır.
  useEffect(() => {
    if (paused) return
    const id = setTimeout(() => dispatch(dismissToast(toast.id)), DURATION[toast.type] ?? 4000)
    return () => clearTimeout(id)
  }, [dispatch, toast.id, toast.type, paused])

  return (
    // role="alert" — ekran oxuyucu dərhal oxuyur (xətalar); role="status" — sakit, növbəsi çatanda.
    <div
      className="pointer-events-auto flex animate-pop items-start gap-3 rounded-card border border-line bg-surface py-2.5 pr-1.5 pl-3.5 shadow-pop"
      role={toast.type === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Icon name={tone.icon} size={19} className={`mt-1.75 ${tone.color}`} />
      <p className="flex-1 py-1.5 text-[14px] leading-snug">{toast.message}</p>
      <button
        type="button"
        className="icon-btn icon-btn-sm mt-0.5"
        aria-label="Bildirişi bağla"
        onClick={() => dispatch(dismissToast(toast.id))}
      >
        <Icon name="x" size={15} />
      </button>
    </div>
  )
}

// Toaster — bildirişlər konteyneri. pointer-events-none — boş hissə altındakı səhifəyə klikləri
// bloklamasın (hər bildirişin özü pointer-events-auto-dur). aria-live="polite" — yeni bildirişlər elan olunur.
export default function Toaster() {
  // Redux-dakı bildirişlər (uiSlice).
  const toasts = useSelector((state) => state.ui.toasts)
  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-3 z-1000 grid justify-items-stretch gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-95"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} />
      ))}
    </div>
  )
}