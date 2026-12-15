/**
 * components/EmptyState.jsx — siyahı boş olanda
 */
import Icon from './Icon'

export default function EmptyState({ icon = 'checklist', title, text, action }) {
  return (
    <div className="grid justify-items-center gap-2 px-5 py-10 text-center">
      <span className="mb-1 grid size-[52px] place-items-center rounded-[14px] bg-accent-soft text-accent">
        <Icon name={icon} size={26} />
      </span>
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {text && <p className="max-w-[42ch] text-ink-2">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}