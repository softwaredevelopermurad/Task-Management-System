/**
 * components/Avatar.jsx — adın baş hərfləri ilə dairə
 * Rəng addan hesablanır: eyni insan hər yerdə eyni rəngdə görünür.
 */
import { initials } from '../utils/format'

const COLORS = ['#2f5bea', '#0f8a6c', '#c2410c', '#7c3aed', '#be123c', '#0369a1', '#a16207', '#4d7c0f']

function colorFor(text = '') {
  let hash = 0
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) | 0
  return COLORS[Math.abs(hash) % COLORS.length]
}

export default function Avatar({ name, size = 32, title }) {
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full font-semibold tracking-[0.02em] text-white select-none"
      style={{ width: size, height: size, fontSize: size * 0.4, background: colorFor(name) }}
      title={title ?? name}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}