import type { Product } from '../data/types'
import { useLanguage } from '../i18n'

/** The tone of the sample, by words in the English material. Other woods get the middle tone. */
const TONES: [RegExp, string][] = [
  [/walnut|wenge|dark/i, 'sample-dark'],
  [/oak|pine|ash|maple|birch|light/i, 'sample-pale'],
]

/** A piece of the wood like the samples in the workshop, with the facts of the piece beside it. */
export function WoodSample({ product }: { product: Product }) {
  const { t, pick } = useLanguage()
  const tone = TONES.find(([words]) => words.test(product.material.en))?.[1] ?? ''
  const rows = [
    [t.product.dimensions, pick(product.dimensions)],
    [t.product.finish, pick(product.finish)],
    [t.product.madeIn, t.product.madeInValue],
  ]
  return (
    <section aria-label={t.product.sample} className="grid bg-mist sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">
      <div className={`sample ${tone}`}>
        <span aria-hidden="true" className="ticket-hole" />
        <p>
          <span className="block text-sm font-semibold opacity-90">{t.product.material}</span>
          <span className="block text-xl font-extrabold leading-snug xl:text-2xl">{pick(product.material)}</span>
        </p>
      </div>
      <div className="p-5 sm:p-6 lg:self-center lg:px-12 lg:py-8">
        <dl className="grid gap-x-6 gap-y-1 sm:gap-y-3 lg:grid-cols-3 lg:gap-x-10">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-wrap justify-between gap-x-6 py-1 lg:block">
              <dt className="text-ink-muted">{label}</dt>
              <dd className="font-semibold lg:mt-1.5 lg:text-lg lg:leading-snug">{value}</dd>
            </div>
          ))}
        </dl>
        {product.madeToOrder && <p className="mt-4 border-t border-ink/10 pt-4 text-sm leading-relaxed text-ink-muted lg:mt-6 lg:pt-5 lg:text-base">{t.product.madeToOrderNote}</p>}
      </div>
    </section>
  )
}
