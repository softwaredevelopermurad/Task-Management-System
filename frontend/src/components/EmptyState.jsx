/**
 * components/EmptyState.jsx — siyahı boş olanda: nə baş verdiyini
 * və növbəti addımı göstərir.
 */
import Icon from './Icon'

export default function EmptyState({ icon = 'inbox', title, text, action, compact = false }) {
  return (
    <div className={`grid justify-items-center gap-1.5 text-center ${compact ? 'px-4 py-7' : 'px-5 py-14'}`}>
      <span
        className={`mb-2 grid place-items-center rounded-full border border-dashed border-line-strong text-ink-3 ${
          compact ? 'size-11' : 'size-14'
        }`}
      >
        <Icon name={icon} size={compact ? 20 : 24} />
      </span>
      <h3 className="font-sans text-[15px] font-semibold">{title}</h3>
      {text && <p className="max-w-[44ch] text-[14px] text-ink-2">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}