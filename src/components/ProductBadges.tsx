import type { Product } from '../data/types'
import { useLanguage } from '../i18n'

/** Labels on product images: the offer first, then New / Limited. A percentage says nothing without a price, so then it is only "On offer". */
export function ProductBadges({ product, onPhoto = true }: { product: Product; onPhoto?: boolean }) {
  const { t } = useLanguage()
  if (!product.offer && !product.tag) return null
  return (
    <div className={`flex flex-wrap gap-1.5 ${onPhoto ? 'absolute left-3 right-3 top-3 z-10 [&>*]:shadow-[0_2px_8px_rgba(20,8,2,.45)]' : ''}`}>
      {product.offer && <span className="tag tag-brand">{product.priceBirr ? t.common.offer(product.offer.percent) : t.common.onOffer}</span>}
      {product.tag && <span className={`tag ${onPhoto ? '' : 'bg-mist text-ink'}`}>{t.common.tag[product.tag]}</span>}
    </div>
  )
}
