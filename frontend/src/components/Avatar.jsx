/**
 * components/Avatar.jsx — adın baş hərfləri ilə dairə
 * Rəng addan hesablanır: eyni insan hər yerdə eyni rəngdə görünür.
 *
 * ProjectMark — layihənin "nişanı" (kvadrat). Siyahıda, menyuda və başlıqda
 * eyni rəng layihəni gözlə tez tapmağa kömək edir.
 */
import { initials } from '../utils/format'

/** Avatar və layihə nişanı üçün palitra — işıqlı və qaranlıq fonda ağ yazı oxunur */
const COLORS = [
  '#0b756b', // Xəzər yaşılı
  '#2d5fd0', // kobalt
  '#b4482c', // nar qırmızısı
  '#6f4bc2', // bənövşəyi
  '#a2620a', // zəfəran
  '#1f7a3f', // zeytun yaşılı
  '#b13a6a', // tut
  '#3f5a66', // şiferi
]

function colorFor(text = '') {
  let hash = 0
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) | 0
  return COLORS[Math.abs(hash) % COLORS.length]
}

export default function Avatar({ name, size = 32, title, ring = false }) {
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full font-semibold text-white select-none ${
        ring ? 'ring-2 ring-surface' : ''
      }`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.38)),
        letterSpacing: '0.01em',
        background: name ? colorFor(name) : 'var(--c-line-strong)',
      }}
      title={title ?? name}
      aria-hidden="true"
    >
      {name ? initials(name) : '?'}
    </span>
  )
}

export function ProjectMark({ name, size = 32 }) {
  const color = colorFor(name ?? '')
  return (
    <span
      className="inline-grid shrink-0 place-items-center font-display font-bold select-none"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        fontSize: Math.round(size * 0.42),
        color,
        background: `color-mix(in oklab, ${color} 16%, var(--c-surface))`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${color} 24%, transparent)`,
      }}
      aria-hidden="true"
    >
      {(name ?? '?').trim().charAt(0).toLocaleUpperCase('az')}
    </span>
  )
}