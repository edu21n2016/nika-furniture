import type { Product } from '../data/types'
import { useLanguage } from '../i18n'

/** Price in Birr, or "Ask for price" when the shop has not set one. An offer shows the old price struck through. */
export function Price({ product, className = '' }: { product: Product; className?: string }) {
  const { t } = useLanguage()
  const { priceBirr, offer } = product
  if (!priceBirr) return <p className={`font-semibold text-accent ${className}`}>{t.common.askPrice}</p>
  const current = offer ? Math.round(priceBirr * (1 - offer.percent / 100)) : priceBirr
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2.5 font-semibold tabular-nums text-ink ${className}`}>
      {t.common.price(current.toLocaleString('en-US'))}
      {offer && <s className="text-[.8em] font-normal text-ink-muted">{t.common.price(priceBirr.toLocaleString('en-US'))}</s>}
    </p>
  )
}
