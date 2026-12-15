/**
 * components/ConfirmDialog.jsx — "Əminsiniz?" pəncərəsi
 */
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
      <p className="text-ink-2">{message}</p>
    </Modal>
  )
}