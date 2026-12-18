/**
 * components/Avatar.jsx — adın baş hərfləri ilə dairə
 * Rəng addan hesablanır: eyni insan hər yerdə eyni rəngdə görünür.
 *
 * ProjectMark — layihənin "nişanı" (kvadrat). Siyahıda, menyuda və başlıqda
 * eyni rəng layihəni gözlə tez tapmağa kömək edir.
 */
// initials("Aysel Quliyeva") → "AQ" (utils/format.js).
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

// ─────────────────────────────────────────────────────────────
// colorFor — mətndən (addan) rəng seçir.
// Addan sadə "hash" (rəqəm) hesablanır və palitradan ona uyğun rəng götürülür.
// Eyni ad həmişə eyni rəqəmi, deməli eyni rəngi verir — rəngi heç yerdə saxlamağa ehtiyac yoxdur.
// ─────────────────────────────────────────────────────────────
function colorFor(text = '') {
  let hash = 0
  // Hər simvol üçün: hash = hash * 31 + simvolun kodu. 31 — hash-lərdə ənənəvi seçilən sadə ədəd.
  // "| 0" — nəticəni 32 bitlik tam ədədə çevirir ki, rəqəm sonsuz böyüməsin.
  // for...of mətni simvol-simvol gəzir ("ə", "ş" kimi hərflər də daxil).
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) | 0
  // hash mənfi ola bilər — Math.abs. "% COLORS.length" — 0-dan 7-yə qədər indeks.
  return COLORS[Math.abs(hash) % COLORS.length]
}

// ─────────────────────────────────────────────────────────────
// Avatar — adın baş hərfləri yazılmış rəngli dairə.
//   name  — ad (rəng və baş hərflər bundan)
//   size  — ölçü (px)
//   title — tooltip; verilməsə adın özü
//   ring  — kənarda fon rəngli halqa (avatarlar üst-üstə düzüləndə bir-birindən ayrılsın)
// ─────────────────────────────────────────────────────────────
export default function Avatar({ name, size = 32, title, ring = false }) {
  // style: eni və hündürlüyü size qədər; şrift ölçüsü size-ın 38%-i, amma 10px-dən az deyil;
  // fon — addan rəng, ad yoxdursa boz (CSS dəyişəni --c-line-strong).
  // aria-hidden — ad adətən avatarın yanında yazılır; ekran oxuyucu baş hərfləri ayrıca oxumasın.
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full font-semibold text-white select-none ${ring ? 'ring-2 ring-surface' : ''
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
      {/* Ad yoxdursa (məs. silinmiş istifadəçi) "?" göstərilir */}
      {name ? initials(name) : '?'}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────
// ProjectMark — layihənin kvadrat nişanı: adın ilk hərfi, rəngi addan.
// ─────────────────────────────────────────────────────────────
export function ProjectMark({ name, size = 32 }) {
  const color = colorFor(name ?? '')
  // color-mix(in oklab, rəng 16%, fon) — rəngin 16%-i fonla qarışdırılır: açıq, yumşaq fon alınır.
  // inset box-shadow — içəridən 1px "çərçivə" (rəngin 24%-i); border kimi ölçünü dəyişmir.
  // borderRadius ölçüyə mütənasibdir (28%) — böyük də, kiçik də nişan eyni formada görünür.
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
      {/* İlk hərf Azərbaycan qaydası ilə böyüdülür: "i" → "İ" (adi toUpperCase "I" verərdi) */}
      {(name ?? '?').trim().charAt(0).toLocaleUpperCase('az')}
    </span>
  )
}