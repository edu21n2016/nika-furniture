import { Fragment } from 'react'
import type { Product } from '../data/types'
import { useLanguage } from '../i18n'
import { HoverDetails } from './HoverDetails'

/** Wood, size and made-to-order note of a piece over its photo. The price is always visible under the card. */
export function ProductDetails({ product, large = false }: { product: Product; large?: boolean }) {
  const { t, pick } = useLanguage()
  return (
    // The padding keeps clear of the title that is cut into the photo's corner.
    <HoverDetails action={t.common.viewPiece} className={large ? 'pb-24 sm:pb-28' : 'pb-16 sm:pb-[4.5rem]'}>
      <dl className="grid max-w-[17rem] grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[15px]">
        {[
          [t.product.material, pick(product.material)],
          [t.product.dimensions, pick(product.dimensions)],
        ]
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <Fragment key={label}>
              <dt className="text-white/75">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </Fragment>
          ))}
      </dl>
      {product.madeToOrder && <p className="mt-2 text-sm text-[#f3d9b4]">{t.common.madeToOrder}</p>}
    </HoverDetails>
  )
}

/** The same details as a line under the card, for touch screens. */
export function ProductDetailsLine({ product }: { product: Product }) {
  const { pick } = useLanguage()
  const material = pick(product.material)
  const dimensions = pick(product.dimensions)
  if (!material && !dimensions) return null
  return (
    <p className="touch-only mt-1 text-sm text-ink-muted">
      {material}
      {material && dimensions && <span className="max-sm:hidden"> · </span>}
      <span className="max-sm:block">{dimensions}</span>
    </p>
  )
}
