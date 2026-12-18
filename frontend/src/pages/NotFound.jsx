/**
 * pages/NotFound.jsx — 404
 */
import { Link } from 'react-router'
import Icon, { Logo } from '../components/Icon'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// NotFound — heç bir marşruta uyğun gəlməyən ünvan üçün.
// grid-rows-[auto_1fr] — yuxarıda loqo, qalan hissədə məzmun ortada.
export default function NotFound() {
  useDocumentTitle('Səhifə tapılmadı')
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-paper p-6">
      <Link to="/" className="justify-self-start no-underline hover:no-underline">
        <Logo />
      </Link>
      <div className="grid max-w-110 content-center justify-self-center gap-3 text-center">
        <span className="font-display text-[clamp(88px,14vw,140px)] leading-none font-bold tracking-[-0.06em] text-line-strong">
          404
        </span>
        <h1 className="text-[24px] font-bold tracking-[-0.02em]">Bu ünvanda səhifə yoxdur</h1>
        <p className="text-ink-2">Link köhnəlmiş və ya səhv yazılmış ola bilər. Ana səhifədən davam edin.</p>
        <div className="mt-3">
          <Link to="/" className="btn btn-primary">
            <Icon name="home" size={16} /> Ana səhifəyə qayıt
          </Link>
        </div>
      </div>
    </div>
  )
}