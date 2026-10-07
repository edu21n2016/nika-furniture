import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'

export function NotFound() {
  const { t } = useLanguage()
  usePageMeta(t.meta.notFound)
  return (
    <section className="container-site flex min-h-[70svh] flex-col items-center justify-center pb-20 pt-36 text-center">
      <p className="kicker">404</p>
      <h1 className="h-display mt-5 max-w-2xl text-5xl sm:text-6xl">{t.notFound.title}</h1>
      <p className="lead mt-5 max-w-md">{t.notFound.lead}</p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Link to="/showroom" className="btn btn-primary">
          {t.nav.showroom} <ArrowRight size={16} />
        </Link>
        <Link to="/" className="btn btn-outline">
          {t.common.backHome}
        </Link>
      </div>
    </section>
  )
}
