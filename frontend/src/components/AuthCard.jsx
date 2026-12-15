/**
 * components/AuthCard.jsx — giriş və qeydiyyat səhifələrinin ortaq karkası
 */
import logo from '../assets/logo.svg'

export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(1200px_500px_at_50%_-10%,var(--c-accent-soft),transparent_70%)] px-4 py-6">
      <div className="grid w-full max-w-[420px] gap-3.5 rounded-2xl border border-line bg-surface px-[18px] py-6 shadow-pop sm:p-8">
        <div className="mb-1.5 flex items-center gap-2.5 text-lg font-bold">
          <img src={logo} alt="" width="40" height="40" />
          <span>TaskFlow</span>
        </div>
        <h1 className="text-[clamp(22px,3vw,28px)] leading-tight font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-ink-2">{subtitle}</p>}
        {children}
        {footer && <p className="text-center text-sm text-ink-2">{footer}</p>}
      </div>
    </div>
  )
}