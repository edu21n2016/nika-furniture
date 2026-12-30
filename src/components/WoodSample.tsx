import { Link } from 'react-router-dom'
import { ArrowRight, Ruler } from 'lucide-react'
import type { Product } from '../data/types'
import { useLanguage } from '../i18n'

/** The wood of the drawers, by words in the English material. Other woods get the middle tone. */
const TONES: [RegExp, string][] = [
  [/walnut|wenge|dark/i, 'chest-dark'],
  [/oak|pine|ash|maple|birch|light/i, 'chest-pale'],
]

/** Drawers beside each other, for one to six facts. With five, the last one is twice as wide. */
const COLUMNS = ['', '', 'sm:grid-cols-2', 'sm:grid-cols-3', 'sm:grid-cols-2 lg:grid-cols-4', 'sm:grid-cols-2 lg:grid-cols-3 sm:[&>:last-child]:col-span-2', 'sm:grid-cols-2 lg:grid-cols-3']

/** Keeps "180 × 200 cm" on one line. */
const keepSizes = (text: string) => text.replace(/ × /g, '\u00a0×\u00a0').replace(/(\d) (?=cm|ሴ)/g, '$1\u00a0')

/** The facts of a piece, each on its own drawer in the same wood. */
export function WoodSample({ product }: { product: Product }) {
  const { t, pick } = useLanguage()
  const tone = TONES.find(([words]) => words.test(product.material.en))?.[1] ?? ''
  const facts = [
    [t.product.material, pick(product.material)],
    [t.product.dimensions, pick(product.dimensions)],
    [t.product.finish, pick(product.finish)],
    [t.product.delivery, pick(product.delivery)],
    [t.product.guarantee, pick(product.guarantee)],
    [t.product.madeIn, t.product.madeInValue],
  ].filter(([, value]) => value)
  return (
    <section aria-label={t.product.sample} className={`chest ${tone}`}>
      <div className="chest-body">
        <dl className={`grid gap-1.5 sm:gap-2 ${COLUMNS[facts.length]}`}>
          {facts.map(([label, value]) => (
            <div key={label} className="drawer">
              <dt className="text-[15px] font-semibold opacity-90 lg:text-base">{label}</dt>
              <dd className="mt-1 text-balance text-xl font-extrabold leading-snug sm:text-2xl lg:max-xl:text-xl xl:text-[1.7rem]">
                {/* Two sizes, such as mattress and headboard, each get their own line. */}
                {value.split(' · ').map((part) => (
                  <span key={part} className="block">
                    {keepSizes(part)}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        {product.madeToOrder && (
          <div className="flex flex-col items-center justify-center gap-x-6 gap-y-3 px-3 pb-1 pt-3 text-center font-semibold leading-snug sm:flex-row sm:pt-4 sm:text-lg">
            <p>{t.product.madeToOrderNote}</p>
            <Link to={`/contact?piece=${product.slug}#order`} className="btn btn-light shrink-0 [text-shadow:none] hover:!bg-brand hover:text-white">
              <Ruler size={18} /> {t.product.askSize} <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
