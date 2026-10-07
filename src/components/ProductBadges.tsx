import type { Product } from '../data/types'
import { useLanguage } from '../i18n'

/** Corner badges on product images: limited-time offer first, then New / Limited. */
export function ProductBadges({ product, className = 'absolute left-4 top-4' }: { product: Product; className?: string }) {
  const { t } = useLanguage()
  if (!product.offer && !product.tag) return null
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {product.offer && (
        <span className="tag bg-brand text-white">
          {t.common.offer(product.offer.percent)} · {t.common.limitedOffer}
        </span>
      )}
      {product.tag && <span className="tag">{t.common.tag[product.tag]}</span>}
    </div>
  )
}
