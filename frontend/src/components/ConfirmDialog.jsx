/**
 * components/ConfirmDialog.jsx — "Əminsiniz?" pəncərəsi
 * danger=true olanda xəbərdarlıq ikonu və qırmızı düymə göstərilir.
 */
import Icon from './Icon'
import Modal from './Modal'
import { Spinner } from './Spinner'

export default function ConfirmDialog({
  open,
  title = 'Əminsiniz?',
  message,
  confirmLabel = 'Təsdiqlə',
  danger = false,
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      busy={loading}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
            Ləğv et
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <Spinner size={14} />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        {danger && (
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-danger-soft text-danger">
            <Icon name="alert" size={20} />
          </span>
        )}
        <p className="pt-0.5 text-ink-2">{message}</p>
      </div>
    </Modal>
  )
}