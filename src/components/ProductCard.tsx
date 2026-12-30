import { Link } from 'react-router-dom'
import type { Product, Room } from '../data/types'
import { useLanguage } from '../i18n'
import { ratioOf } from '../lib/photoRows'
import { Img } from './Img'
import { PhotoCaption } from './PhotoCaption'
import { Price } from './Price'
import { ProductBadges } from './ProductBadges'
import { ProductDetails, ProductDetailsLine } from './ProductDetails'

type Props = {
  product: Product
  room?: Room
  sizes?: string
  /** Shape of the photo. */
  shape?: string
  /** Width divided by height of the photo, instead of an aspect class in `shape`. */
  ratio?: number
  /** On wide screens, stretch the photo so the card fills the height of its place. */
  fill?: boolean
  /** The place is wide: show a tall photo whole instead of cut. `plain`: only furniture on a plain background, because a photo of a room fills the place better. */
  whole?: 'plain' | 'any'
}

export function ProductCard({ product, room, sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw', shape = 'aspect-[4/5]', ratio, fill = false, whole }: Props) {
  const { pick } = useLanguage()
  const name = pick(product.name)
  const own = ratioOf(product.photos[0])
  return (
    <Link to={`/showroom/${product.slug}`} className={`group block ${fill ? 'lg:flex lg:h-full lg:flex-col' : ''}`}>
      <div className={`relative ${fill ? 'lg:flex lg:flex-1' : ''}`}>
        <div className={`media-frame media-zoom ${shape} ${fill ? 'lg:aspect-auto lg:flex-1' : ''}`} style={ratio ? { aspectRatio: ratio } : undefined}>
          <Img photo={product.photos[0]} whole={(own < 1 && (whole === 'any' || (whole === 'plain' && product.photos[0].plain))) || (ratio && own > ratio ? 'wide' : 'odd')} alt={name} sizes={sizes} className={`object-[50%_35%] ${fill ? 'lg:absolute lg:inset-0' : ''}`} />
          <ProductDetails product={product} />
          <ProductBadges product={product} />
        </div>
        <PhotoCaption>
          <h3 className="h-title line-clamp-2 text-base transition-colors group-hover:text-accent lg:text-xl">{name}</h3>
        </PhotoCaption>
      </div>
      <div className="card-foot mt-1.5 text-[15px]">
        <div className="card-facts">
          {room && <p className="text-ink-muted">{pick(room.name)}</p>}
          <Price product={product} />
        </div>
      </div>
      <ProductDetailsLine product={product} />
    </Link>
  )
}
