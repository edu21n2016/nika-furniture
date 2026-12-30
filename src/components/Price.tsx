import type { Product } from '../data/types'
import { useLanguage } from '../i18n'
import { priceNow } from '../lib/price'

/** Price in Birr, or "Ask for price" when the shop has not set one. An offer shows the old price struck through. */
export function Price({ product, className = '' }: { product: Product; className?: string }) {
  const { t } = useLanguage()
  const { priceBirr, priceFrom, offer } = product
  const current = priceNow(product)
  if (!priceBirr || !current) return <p className={`font-semibold text-accent ${className}`}>{t.common.askPrice}</p>
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2.5 font-semibold tabular-nums text-ink ${className}`}>
      {t.common[priceFrom ? 'priceFrom' : 'price'](current.toLocaleString('en-US'))}
      {offer && <s className="text-[.8em] font-normal text-ink-muted">{t.common.price(priceBirr.toLocaleString('en-US'))}</s>}
    </p>
  )
}
