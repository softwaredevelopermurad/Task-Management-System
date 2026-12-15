/**
 * components/Toaster.jsx — ekranın küncündə bildirişlər
 */
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { dismissToast } from '../redux/uiSlice'
import Icon from './Icon'

const DURATION = { success: 3000, info: 4000, error: 6000 }

const ICON_STYLES = {
  success: 'bg-success-soft text-success',
  info: 'bg-accent-soft text-accent',
  error: 'bg-danger-soft text-danger',
}

function Toast({ toast }) {
  const dispatch = useDispatch()

  useEffect(() => {
    const id = setTimeout(() => dispatch(dismissToast(toast.id)), DURATION[toast.type] ?? 4000)
    return () => clearTimeout(id)
  }, [dispatch, toast.id, toast.type])

  return (
    <div
      className="flex animate-pop items-start gap-2.5 rounded-[10px] border border-line bg-surface py-3 pr-2 pl-3.5 shadow-pop"
      role={toast.type === 'error' ? 'alert' : 'status'}
    >
      <span className={`mt-[3px] grid size-[26px] shrink-0 place-items-center rounded-full ${ICON_STYLES[toast.type]}`}>
        <Icon name={toast.type === 'error' ? 'alert' : 'check'} size={16} />
      </span>
      <p className="flex-1 pt-1.5 text-sm">{toast.message}</p>
      <button type="button" className="icon-btn" aria-label="Bağla" onClick={() => dispatch(dismissToast(toast.id))}>
        <Icon name="x" size={16} />
      </button>
    </div>
  )
}

export default function Toaster() {
  const toasts = useSelector((state) => state.ui.toasts)
  return (
    <div className="fixed right-4 bottom-4 z-[1000] grid w-[min(380px,calc(100vw-32px))] gap-2.5" aria-live="polite">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} />
      ))}
    </div>
  )
}  