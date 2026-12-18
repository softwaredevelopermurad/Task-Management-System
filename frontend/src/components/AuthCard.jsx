/**
 * components/AuthCard.jsx — giriş və qeydiyyat səhifələrinin ortaq karkası
 * Solda forma, geniş ekranda sağda məhsulun özü: kiçik Kanban lövhəsi.
 * Səhifə açılanda bir kart "İcrada"dan "Yoxlamada"ya keçir — TaskFlow-un mahiyyəti.
 *
 * PasswordInput — şifrə sahəsi + "göstər / gizlət" düyməsi (giriş, qeydiyyat, profil)
 * PasswordRules — şifrə qaydaları yazdıqca yoxlanılır
 */
// useState — komponentin daxili vəziyyəti (state) üçün React hook-u.
// Link — səhifəni yeniləmədən başqa marşruta keçən keçid (react-router).
import { useState } from 'react'
import { Link } from 'react-router'
import { PASSWORD_RULES, statusStyle, TASK_STATUSES } from '../utils/constants'
import Avatar from './Avatar'
import Icon, { Logo } from './Icon'

// DEMO — sağdakı illüstrasiya üçün nümunə kartlar (saxta data, serverə sorğu getmir).
// Açarlar TASK_STATUSES-dakı value-larla eynidir: hər sütun öz kartlarını buradan götürür.
const DEMO = {
  todo: [
    { title: 'Push bildiriş ekranı', who: 'Aysel Quliyeva' },
    { title: 'App Store mətnləri', who: 'Elvin Babayev' },
  ],
  in_progress: [{ title: 'Ödəniş validasiyası', who: 'Səbinə Əliyeva' }],
  review: [{ title: 'Giriş ekranının dizaynı', who: 'Tural Həsənov' }],
  done: [
    { title: 'Crash hesabatları', who: 'Rəşad Məmmədov' },
    { title: 'Endirim kodu', who: 'Nigar İsmayılova' },
  ],
}

// ─────────────────────────────────────────────────────────────
// MiniCard — illüstrasiyadakı kiçik kart: başlıq, boz "zolaq" və avatar.
// className və style xaricdən əlavə üslub vermək üçündür (məs. hərəkət edən kart).
// ─────────────────────────────────────────────────────────────
function MiniCard({ title, who, className = '', style }) {
  return (
    <div
      className={`grid gap-2.5 rounded-[9px] bg-white p-2.5 text-[12.5px] leading-snug font-medium text-[#142320] shadow-[0_1px_2px_rgb(0_0_0/20%)] ${className}`}
      style={style}
    >
      {title}
      {/* Alt sətir: solda boz zolaq (təsvirin "yeri"), sağda icraçının avatarı */}
      <span className="flex items-center justify-between">
        <span className="h-1.5 w-8 rounded-full bg-[#e1e6e3]" />
        <Avatar name={who} size={18} />
      </span>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// BoardIllustration — 4 sütunlu kiçik Kanban lövhəsinin şəkli.
// aria-hidden="true" — sırf bəzəkdir, ekran oxuyucu onu oxumur.
// ─────────────────────────────────────────────────────────────
function BoardIllustration() {
  return (
    <div className="relative grid grid-cols-4 gap-2.5" aria-hidden="true">
      {/* Hər status üçün bir sütun. col — sütunun indeksi (0, 1, 2, 3) */}
      {TASK_STATUSES.map((s, col) => (
        <div key={s.value} className="grid content-start gap-2 rounded-xl bg-white/[0.07] p-2">
          {/* Sütun başlığı: statusun rəngli nöqtəsi + adı */}
          <span className="flex items-center gap-1.5 px-1 pt-0.5 pb-1 text-[11.5px] font-medium text-white/75">
            <span className={`size-1.5 rounded-full ${statusStyle(s.value).dot}`} />
            {s.label}
          </span>
          {/* Bu sütunun nümunə kartları. "?? []" — DEMO-da bu status yoxdursa boş massiv */}
          {/* {...c} — c obyektinin sahələri (title, who) ayrı-ayrı props kimi ötürülür */}
          {(DEMO[s.value] ?? []).map((c) => (
            <MiniCard key={c.title} {...c} />
          ))}
          {/* Hərəkət edən kart: İcrada sütunundan Yoxlamada sütununa */}
          {/* Yalnız 2-ci sütunda ("İcrada") əlavə kart çəkilir; animasiya onu "Yoxlamada" sütununa aparır. */}
          {/* animate-[auth-move_...] — aşağıdakı auth-move animasiyası: 1.1 s davam edir, 0.9 s gecikmə ilə başlayır; */}
          {/* "both" — bitəndən sonra kart son vəziyyətdə qalır. relative z-10 — qonşu sütunun üstündən keçsin. */}
          {col === 1 && (
            <MiniCard
              title="Dark mode palitrası"
              who="Leyla Hüseynova"
              className="relative z-10 animate-[auth-move_1.1s_cubic-bezier(0.6,0,0.2,1)_0.9s_both]"
            />
          )}
        </div>
      ))}
      {/* Animasiyanın addımları: 0% yerində → 30% bir az qalxır və əyilir, kölgə böyüyür → */}
      {/* 80% qonşu sütuna çatır → 100% yerə "oturur". */}
      {/* calc(100% + 26px) — kartın öz eni + sütunlar arası boşluq (10px) + iki sütunun daxili */}
      {/* boşluqları (8px + 8px) = düz bir sütun sağa. */}
      {/* <style> teqi animasiyanı komponentin içində təyin edir, ayrıca CSS faylı lazım olmur. */}
      <style>{`@keyframes auth-move{
        0%{transform:translate(0,0) rotate(0)}
        30%{transform:translate(8%,-10px) rotate(2.5deg);box-shadow:0 18px 30px -10px rgb(0 0 0/45%)}
        80%{transform:translate(calc(100% + 26px),-6px) rotate(1deg);box-shadow:0 18px 30px -10px rgb(0 0 0/45%)}
        100%{transform:translate(calc(100% + 26px),0) rotate(0)}
      }`}</style>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// AuthCard — giriş və qeydiyyat səhifələrinin ortaq karkası.
//   title, subtitle — formanın başlığı və alt yazısı
//   children        — formanın özü (Login və ya Register-dən gəlir)
//   footer          — alt hissə (məs. "Hesabınız yoxdur? Hesab yaradın")
// Geniş ekranda (lg) iki sütun: solda forma, sağda illüstrasiya. Dar ekranda yalnız forma.
// ─────────────────────────────────────────────────────────────
export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {/* Sol tərəf: loqo (yuxarıda) və forma (ortada) */}
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <Link to="/login" className="self-start no-underline hover:no-underline">
          <Logo />
        </Link>

        {/* m-auto — forma boş sahənin tam ortasında durur */}
        <div className="m-auto grid w-full max-w-95 gap-5 py-8">
          <div className="grid gap-2">
            <h1 className="text-[clamp(26px,3vw,32px)] leading-[1.1] font-bold tracking-[-0.03em]">{title}</h1>
            {subtitle && <p className="text-[15px] text-ink-2">{subtitle}</p>}
          </div>
          {/* children — AuthCard-ın açılış və bağlanış teqləri arasına yazılan forma */}
          {children}
          {footer && <p className="border-t border-line pt-5 text-[14px] text-ink-2">{footer}</p>}
        </div>
      </div>

      {/* Sağ tərəf: yalnız geniş ekranda görünür ("hidden ... lg:flex") */}
      {/* light-dark(a, b) — CSS funksiyası: işıqlı temada a, qaranlıq temada b rəngi */}
      {/* clamp(min, ideal, max) — ölçü ekran eninə görə dəyişir, amma hüdudlardan çıxmır */}
      <aside className="relative m-3 hidden flex-col justify-center gap-[clamp(40px,7vh,80px)] overflow-hidden rounded-sheet bg-[light-dark(#0a3d38,#0d2725)] p-[clamp(32px,4vw,56px)] text-white lg:flex">
        <p className="max-w-[22ch] font-display text-[clamp(28px,2.8vw,40px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance">
          Komandanızın işi bir lövhədə: kim nə edir, nə gecikir, nə hazırdır.
        </p>
        <BoardIllustration />
      </aside>
    </div>
  )
}

/* ---------------- Şifrə sahəsi ---------------- */

// ─────────────────────────────────────────────────────────────
// PasswordInput — şifrə sahəsi + "göstər / gizlət" düyməsi.
// { className = '', ...props } — className ayrıca götürülür, qalan BÜTÜN props
// (value, onChange, autoComplete, required ...) "...props" ilə birbaşa input-a ötürülür.
// visible — şifrə açıq görünür?
// ─────────────────────────────────────────────────────────────
export function PasswordInput({ className = '', ...props }) {
  const [visible, setVisible] = useState(false)
  return (
    <span className="relative flex items-center">
      {/* type — visible true olanda "text" (şifrə görünür), false olanda "password" (nöqtələr). */}
      {/* type {...props}-dan SONRA yazılıb: xaricdən type gəlsə belə, bu dəyər üstün gəlir. */}
      {/* pr-11 — sağda düymə üçün yer: mətn düymənin altına girmir. */}
      <input {...props} type={visible ? 'text' : 'password'} className={`pr-11 ${className}`} />
      {/* type="button" — formanın içində olsa da formanı göndərmir. */}
      {/* setVisible((v) => !v) — əvvəlki dəyərin əksini yazır (true ↔ false). */}
      {/* aria-pressed — ekran oxuyucuya düymənin basılı (aktiv) olub-olmadığını bildirir. */}
      <button
        type="button"
        className="icon-btn icon-btn-sm absolute right-1.5"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
        aria-pressed={visible}
        title={visible ? 'Gizlət' : 'Göstər'}
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} size={17} />
      </button>
    </span>
  )
}

// ─────────────────────────────────────────────────────────────
// PasswordRules — şifrə qaydalarının siyahısı; istifadəçi yazdıqca hər qayda canlı yoxlanılır.
// Qayda ödənilibsə yaşıl ✓, yoxsa boz dairə.
// ─────────────────────────────────────────────────────────────
export function PasswordRules({ password }) {
  return (
    <ul className="flex flex-wrap gap-x-3.5 gap-y-1" aria-label="Şifrə tələbləri">
      {PASSWORD_RULES.map((rule) => {
        // rule.test — qaydanı yoxlayan funksiya (utils/constants.js), true və ya false qaytarır.
        const ok = rule.test(password)
        return (
          <li
            key={rule.id}
            className={`inline-flex items-center gap-1 text-[12.5px] transition-colors ${ok ? 'text-success' : 'text-ink-3'}`}
          >
            <Icon name={ok ? 'checkCircle' : 'circle'} size={13} stroke={2} />
            {rule.label}
            {/* sr-only — ekranda görünmür, yalnız ekran oxuyucu üçündür ("— ödənilib" / "— ödənilməyib") */}
            <span className="sr-only">{ok ? '— ödənilib' : '— ödənilməyib'}</span>
          </li>
        )
      })}
    </ul>
  )
}