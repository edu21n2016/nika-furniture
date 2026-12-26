import { NotMade } from '../components/NotMade'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'

export function NotFound() {
  const { t } = useLanguage()
  usePageMeta(t.meta.notFound)
  return <NotMade title={t.notFound.title} lead={t.notFound.lead} />
}
