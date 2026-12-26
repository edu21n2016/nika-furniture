import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import type { Product, Room } from '../data/types'
import { useLanguage } from '../i18n'
import { HoverDetails } from './HoverDetails'
import { Img } from './Img'

/** Where each room sits, by how many rooms share the cabinet. On phones the first (and a lone last) room is full width. */
const LAYOUTS: Record<number, string[]> = {
  1: ['col-span-2 lg:col-span-3 lg:row-span-2'],
  2: ['col-span-2 lg:col-span-1 lg:row-span-2', 'col-span-2 lg:row-span-2'],
  3: ['col-span-2 lg:col-span-1 lg:row-span-2', 'lg:col-span-2', 'lg:col-span-2'],
  4: ['col-span-2 lg:col-span-1 lg:row-span-2', 'lg:col-span-2', '', 'col-span-2 lg:col-span-1'],
}

/** A cabinet with a glass front like a TV, walnut boards inside and lit spaces that hold the rooms. Holds up to four rooms. */
export function RoomCabinet({ rooms, products }: { rooms: Room[]; products: Product[] }) {
  const { t, pick } = useLanguage()
  const ref = useRef<HTMLDivElement>(null)

  // The lights go on one after another the first time the cabinet is seen. They are on by default,
  // so the photos are never left dark if this does not run.
  useEffect(() => {
    const cabinet = ref.current
    if (!cabinet || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        cabinet.querySelectorAll('.niche-dark').forEach((shade, index) => {
          shade.animate([{ opacity: 0.86 }, { opacity: 0.86, offset: 0.2 }, { opacity: 0.3, offset: 0.3 }, { opacity: 0.6, offset: 0.4 }, { opacity: 0 }], {
            duration: 1100,
            delay: index * 260,
            fill: 'backwards',
            easing: 'ease-out',
          })
        })
      },
      { threshold: 0.15 },
    )
    observer.observe(cabinet)
    return () => observer.disconnect()
  }, [])

  const layout = LAYOUTS[rooms.length] ?? LAYOUTS[4]
  return (
    <div className="tv-wall relative">
      <div ref={ref} className="cabinet lg:mx-[2.5%]">
        <div className="cabinet-boards grid grid-cols-2 gap-x-2.5 sm:gap-x-4 lg:grid-cols-[1.12fr_1.3fr_1fr] lg:grid-rows-[repeat(2,20rem)]">
          {rooms.map((room, index) => {
            const count = t.common.pieces(products.filter((product) => product.room === room.slug).length)
            return (
              <Link key={room.slug} to={`/showroom?room=${room.slug}`} className={`group relative flex min-w-0 flex-col hover:z-10 focus-visible:z-10 ${layout[index]}`}>
                <div className={`media-frame pop-out niche h-56 sm:h-72 lg:h-auto lg:min-h-0 lg:flex-1 ${layout[index].startsWith('col-span-2') ? 'max-lg:h-60 max-lg:sm:h-80' : ''}`}>
                  <Img photo={room.cover} alt="" sizes={layout[index].includes('lg:col-span-2') ? '(min-width: 1024px) 65vw, 100vw' : '(min-width: 1024px) 34vw, 100vw'} className="lg:absolute lg:inset-0" />
                  <span aria-hidden="true" className="niche-light" />
                  <span aria-hidden="true" className="niche-dark" />
                  <HoverDetails action={t.footer.explore} className="pb-5 sm:pb-6">
                    <p className="max-w-sm text-lg font-semibold leading-snug">{pick(room.tagline)}</p>
                  </HoverDetails>
                </div>
                {/* The board under each space carries the room's name. */}
                <div className="relative z-10 flex flex-1 flex-wrap content-start items-baseline justify-between gap-x-4 px-3 py-3 sm:px-4 lg:min-h-[4.5rem] lg:flex-none lg:content-center">
                  <h3 className="h-title text-lg text-[#fbeed9] sm:text-2xl">{pick(room.name)}</h3>
                  <p className="text-[15px] text-[#f0d9b8]">{count}</p>
                  <p className="touch-only w-full text-sm text-[#f0d9b8]">{pick(room.tagline)}</p>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
      {/* The long walnut table under the screen, with two doors, an open middle and the wooden legs. */}
      <div aria-hidden="true" className="relative mt-5 pb-7 sm:mt-8 sm:pb-9">
        <span className="cabinet-leg left-[7%]" />
        <span className="cabinet-leg right-[7%] -scale-x-100" />
        <div className="tv-table">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  )
}
