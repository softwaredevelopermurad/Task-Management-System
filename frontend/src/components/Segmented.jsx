/**
 * components/Segmented.jsx — bir-birinin yerinə seçilən düymələr qrupu
 *
 *   <Segmented
 *     value={status}
 *     onChange={setStatus}
 *     options={[{ value: 'active', label: 'Aktiv' }, { value: 'archived', label: 'Arxivdə', icon: 'archive' }]}
 *   />
 */
import Icon from './Icon'

export default function Segmented({ options, value, onChange, label }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex rounded-[7px] border border-line bg-surface-2 p-[3px]"
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-[5px] px-3 text-sm font-medium ${
              active ? 'bg-surface text-ink shadow-card' : 'text-ink-2 hover:text-ink'
            }`}
          >
            {option.icon && <Icon name={option.icon} size={15} />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}