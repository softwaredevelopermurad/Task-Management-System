/**
 * components/SearchInput.jsx — ikonlu axtarış sahəsi
 */
import Icon from './Icon'

export default function SearchInput({ value, onChange, placeholder = 'Axtar…', label }) {
  return (
    <label className="relative flex flex-[1_1_220px] items-center sm:max-w-[340px]">
      <Icon name="search" size={16} className="pointer-events-none absolute left-[11px] text-ink-3" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="pl-[34px]"
      />
    </label>
  )
}