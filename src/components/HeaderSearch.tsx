import { Search } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useLanguage } from '../i18n'

/** The wooden Search button. It takes the visitor to the wooden search bar above the showroom's pieces, ready to type. */
export function HeaderSearch() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const inShowroom = pathname === '/showroom'
  return (
    <button type="button" onClick={() => navigate(`/showroom${inShowroom ? search : ''}#results`, { replace: inShowroom })} aria-label={t.nav.search} className="btn-wood lg:px-4">
      <Search size={19} strokeWidth={2.5} aria-hidden="true" />
      <span className="hidden lg:inline">{t.search.submit}</span>
    </button>
  )
}
