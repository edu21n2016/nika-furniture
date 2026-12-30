import type { Product, Room } from '../data/types'
import { useMedia } from '../hooks/useMedia'
import { photoRows, placeOf, ratioOf, ROW_PLANS } from '../lib/photoRows'
import { ProductCard } from './ProductCard'

type Props = {
  products: Product[]
  /** Given when the cards should name their room. */
  rooms?: Room[]
  /** Full rows are shown until at least this many pieces are on the page. */
  limit: number
}

/** Pieces in rows that follow the shape of their photos, so any photo the shop adds fits. */
export function PieceRows({ products, rooms, limit }: Props) {
  const wide = useMedia('(min-width: 1024px)')
  const tablet = useMedia('(min-width: 640px)')
  const ratio = (product: Product) => placeOf(product.photos[0])
  const rows = photoRows(products, ratio, ROW_PLANS[wide ? 'wide' : tablet ? 'tablet' : 'phone'])
  let before = 0
  const shown = rows.filter((row) => {
    const show = before < limit
    before += row.length
    return show
  })

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:gap-12">
      {shown.map((row) => {
        const sum = row.reduce((total, product) => total + ratio(product), 0)
        // A few tall photos alone in a wide row would lose their top and bottom: keep them narrower, in the middle.
        const narrow = wide && sum < 2.1
        return (
          <div key={row[0].slug} className="flex justify-center gap-4 sm:gap-5 lg:gap-8">
            {row.map((product) => {
              const own = ratio(product)
              // Alone in its row it is as wide as the page anyway, so it keeps its own shape.
              const shape = row.length === 1 ? ratioOf(product.photos[0]) : own
              return (
                <div key={product.slug} className="min-w-0" style={{ flex: `${own / Math.min(1, sum)} 1 0%`, maxWidth: narrow ? `calc(64vh * ${own} * 1.4)` : undefined }}>
                  <ProductCard
                    product={product}
                    room={rooms?.find((room) => room.slug === product.room)}
                    shape="lg:max-h-[64vh] lg:min-h-64 w-full"
                    ratio={shape}
                    sizes={`${Math.ceil((own / sum) * 100)}vw`}
                  />
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
