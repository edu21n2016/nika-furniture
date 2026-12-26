import type { Product } from '../data/types'
import { useLanguage } from '../i18n'

/** Labels on product images: the offer first, then New / Limited. A percentage says nothing without a price, so then it is only "On offer". */
export function ProductBadges({ product }: { product: Product }) {
  const { t } = useLanguage()
  if (!product.offer && !product.tag) return null
  return (
    <div className="absolute left-3 right-3 top-3 z-10 flex flex-wrap gap-1.5 [&>*]:shadow-[0_2px_8px_rgba(20,8,2,.45)]">
      {product.offer && <span className="tag tag-brand">{product.priceBirr ? t.common.offer(product.offer.percent) : t.common.onOffer}</span>}
      {product.tag && <span className="tag">{t.common.tag[product.tag]}</span>}
    </div>
  )
}
