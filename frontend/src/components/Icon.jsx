/**
 * components/Icon.jsx — sadə xətti ikonlar (əlavə kitabxana lazım deyil)
 * İstifadə: <Icon name="plus" />  ·  ölçü: size={16}  ·  xətt qalınlığı: stroke={2}
 */
// ─────────────────────────────────────────────────────────────
// PATHS — hər ikonun SVG "path" təsviri (<path d="...">). Hamısı 24×24 koordinatlarda çəkilib.
// Əsas komandalar: M — nöqtəyə keç, L/H/V — xətt (üfüqi/şaquli), A — qövs, Z — fiquru bağla.
// Böyük hərf — mütləq koordinat, kiçik hərf — əvvəlki nöqtəyə nisbətən.
// Yeni ikon əlavə etmək üçün bura yeni açar və path yazmaq kifayətdir.
// ─────────────────────────────────────────────────────────────
const PATHS = {
  home: 'M4 10.2 12 4l8 6.2V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z',
  folder: 'M3.5 7a2 2 0 0 1 2-2h3.6l2 2h7.4a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z',
  check: 'M5 12.5 9.5 17 19 7.5',
  circle: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  checkCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.2l2.4 2.4 4.6-4.8',
  checklist: 'M10 7h10M10 12h10M10 17h10M4 7l1.3 1.3L7.5 6M4 12l1.3 1.3L7.5 11M4 17l1.3 1.3L7.5 16',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0',
  users:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M15.5 4.3a3.5 3.5 0 0 1 0 6.4M18 14a6.5 6.5 0 0 1 3.5 6',
  logout: 'M14 4h3.5A1.5 1.5 0 0 1 19 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M9.5 16.5 5 12l4.5-4.5M5 12h10',
  plus: 'M12 5v14M5 12h14',
  menu: 'M4 7h16M4 12h16M4 17h16',
  x: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  calendar: 'M5 6.5A1.5 1.5 0 0 1 6.5 5h11A1.5 1.5 0 0 1 19 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5zM5 10h14M9 3v4M15 3v4',
  message: 'M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4.5 3.5v-3.5h0a1 1 0 0 1-1-1z',
  trash: 'M4.5 7h15M10 11v5.5M14 11v5.5M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12M9.5 7V4.5h5V7',
  edit: 'M4.5 19.5h3.8L19 8.8a2.1 2.1 0 0 0-3-3L5.3 16.5l-.8 3zM14.5 7.3l2.9 2.9',
  alert: 'M12 4 2.8 19.5h18.4zM12 10v4.2M12 17v.3',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8v.3',
  archive: 'M4 5h16v3.5H4zM5.5 8.5V18a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5M10 12.5h4',
  unarchive: 'M4 5h16v3.5H4zM5.5 8.5V18a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5M12 17v-5M9.5 14 12 11.5l2.5 2.5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2',
  chevronLeft: 'M14.5 6l-6 6 6 6',
  chevronRight: 'M9.5 6l6 6-6 6',
  chevronDown: 'M6 9.5l6 6 6-6',
  list: 'M4 6h16M4 12h16M4 18h10',
  board: 'M4.5 4.5h4v15h-4zM10 4.5h4v10h-4zM15.5 4.5h4v7h-4z',
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  monitor: 'M3.5 5.5A1.5 1.5 0 0 1 5 4h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 16H5a1.5 1.5 0 0 1-1.5-1.5zM9 20h6M12 16v4',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff:
    'M10.6 6a9.6 9.6 0 0 1 1.4-.1c6 0 9.5 6.1 9.5 6.1a17 17 0 0 1-2.6 3.3M6.6 6.9C3.9 8.7 2.5 12 2.5 12s3.5 6.5 9.5 6.5a9 9 0 0 0 4.9-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2M4 4l16 16',
  lock: 'M6.5 10.5h11a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3',
  shield: 'M12 3.5 5 6.2v5.3c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6.2z',
  filter: 'M4 6h16M7 12h10M10 18h4',
  tag: 'M3.5 12.3V4.8a1.3 1.3 0 0 1 1.3-1.3h7.5l8.2 8.2a1.3 1.3 0 0 1 0 1.8l-7.3 7.3a1.3 1.3 0 0 1-1.8 0zM8 8h.01',
  flag: 'M5.5 21V4.5M5.5 4.5h11l-2 4 2 4h-11',
  dots: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  inbox: 'M3.5 13.5 6 5h12l2.5 8.5V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18zM3.5 13.5h5l1 2h5l1-2h5',
  refresh: 'M20 11.5A8 8 0 0 0 5.6 7M4 12.5A8 8 0 0 0 18.4 17M5 3.5V7.5h4M19 20.5v-4h-4',
  send: 'M20.5 3.5 10 14M20.5 3.5 14 20.5l-4-6.5-6.5-4z',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
}

// ─────────────────────────────────────────────────────────────
// Icon — ikon komponenti.
//   name      — PATHS-dakı açar
//   size      — ölçü (px)
//   stroke    — xəttin qalınlığı
//   className — əlavə klasslar (məs. rəng: "text-accent")
//   title     — verilsə ikon mənalı sayılır və ekran oxuyucu onu oxuyur
// ─────────────────────────────────────────────────────────────
export default function Icon({ name, size = 18, stroke = 1.75, className = '', title }) {
  // Belə ikon yoxdursa heç nə çəkilmir (xəta vermir).
  const d = PATHS[name]
  if (!d) return null
  // viewBox="0 0 24 24" — path-lərin koordinat sistemi; width/height real ölçüdür, ikon miqyaslanır.
  // fill="none" + stroke="currentColor" — ikon dolu deyil, xətlə çəkilir; rəngi valideynin mətn rəngidir.
  // "more" və "dots" nöqtələrdən ibarətdir — xətt qalın (2.8) olmalıdır ki, nöqtələr görünsün.
  // title varsa: role="img" (mənalı şəkil); yoxdursa: aria-hidden (bəzək).
  return (
    <svg
      className={`shrink-0 ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' || name === 'dots' ? 2.8 : stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      <path d={d} />
    </svg>
  )
}

/**
 * TaskFlow nişanı: üç kart sütunlar arasında irəliləyir — tapşırığın "axını".
 * Rəng temadan gəlir (var(--c-accent)), qaranlıq temada da düzgün görünür.
 * Köhnə assets/logo.svg-ni saxlamaq istəsəniz, <Logo /> əvəzinə <img src={logo} /> yazın.
 */
export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      {/* Fon: 32×32 kvadrat, rx="9" — künclərin yumruluğu. Rəng temanın vurğu rəngidir. */}
      <rect width="32" height="32" rx="9" fill="var(--c-accent)" />
      {/* Üç "kart": hər biri 3.5px sağa, 5.5px aşağı sürüşür və getdikcə tündləşir (0.5 → 0.75 → 1) */}
      <rect x="7" y="8.5" width="11" height="4" rx="2" fill="var(--c-on-accent)" opacity="0.5" />
      <rect x="10.5" y="14" width="11" height="4" rx="2" fill="var(--c-on-accent)" opacity="0.75" />
      <rect x="14" y="19.5" width="11" height="4" rx="2" fill="var(--c-on-accent)" />
    </svg>
  )
}

// Logo — nişan + "TaskFlow" yazısı yan-yana.
export function Logo({ size = 28, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      <span className="font-display text-[18px] font-bold tracking-[-0.03em] text-ink">TaskFlow</span>
    </span>
  )
}