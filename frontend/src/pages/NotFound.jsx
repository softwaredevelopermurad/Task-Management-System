/**
 * pages/NotFound.jsx — 404
 */
import { Link } from 'react-router'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function NotFound() {
  useDocumentTitle('Səhifə tapılmadı')
  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="grid max-w-[440px] justify-items-center gap-3 text-center">
        <span className="text-[64px] leading-none font-extrabold tracking-tighter text-accent">404</span>
        <h1 className="text-2xl font-semibold">Səhifə tapılmadı</h1>
        <p className="text-ink-2">Axtardığınız səhifə mövcud deyil və ya köçürülüb.</p>
        <Link to="/" className="btn btn-primary">
          Ana səhifəyə qayıt
        </Link>
      </div>
    </div>
  )
}