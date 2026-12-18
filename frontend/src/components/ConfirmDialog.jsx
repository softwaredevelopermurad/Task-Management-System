/**
 * components/ConfirmDialog.jsx — "Əminsiniz?" pəncərəsi
 * danger=true olanda xəbərdarlıq ikonu və qırmızı düymə göstərilir.
 */
import Icon from './Icon'
import Modal from './Modal'
import { Spinner } from './Spinner'

// ─────────────────────────────────────────────────────────────
// ConfirmDialog — təsdiq pəncərəsi. Props (default dəyərlər destructuring-də verilib):
//   open         — açıqdır?
//   title        — başlıq (default "Əminsiniz?")
//   message      — izah mətni
//   confirmLabel — təsdiq düyməsinin yazısı
//   danger       — təhlükəli əməliyyat: qırmızı düymə və xəbərdarlıq ikonu
//   loading      — əməliyyat gedir: düymələr bloklanır, spinner görünür
//   onConfirm    — təsdiq basılanda, onClose — bağlananda
// ─────────────────────────────────────────────────────────────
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
  // Modal üzərində qurulub. busy={loading} — əməliyyat gedərkən pəncərə Esc və ya fon kliki ilə bağlanmır.
  // footer — pəncərənin alt paneli. <>...</> — Fragment: əlavə DOM elementi yaratmadan bir neçə elementi qruplaşdırır.
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      busy={loading}
      footer={
        <>
          {/* Əməliyyat gedərkən (loading) hər iki düymə bloklanır — iki dəfə basılmasın */}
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
      {/* Gövdə: danger olanda solda qırmızı ikon, sağda mesaj */}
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