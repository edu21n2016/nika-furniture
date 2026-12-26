import type { Product } from '../data/types'
import { useLanguage } from '../i18n'
import { GlassHover } from './GlassHover'

/** Wood, size and made-to-order note of a piece, on the glass over its photo. */
export function ProductGlass({ product }: { product: Product }) {
  const { t, pick } = useLanguage()
  return (
    <GlassHover action={t.common.viewPiece}>
      {[
        [t.product.material, pick(product.material)],
        [t.product.dimensions, pick(product.dimensions)],
      ].map(([label, value]) => (
        <p key={label}>
          <span className="block text-sm text-white/75">{label}</span>
          <span className="font-semibold">{value}</span>
        </p>
      ))}
      {product.madeToOrder && <p className="text-sm text-[#f3d9b4]">{t.common.madeToOrder}</p>}
    </GlassHover>
  )
}
