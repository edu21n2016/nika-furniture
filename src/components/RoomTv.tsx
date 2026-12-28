import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import type { Product, Room } from '../data/types'
import { useLanguage } from '../i18n'
import { HoverDetails } from './HoverDetails'
import { Img } from './Img'
import { LampArt, PlantArt } from './TvSceneArt'

/** Where each room sits on the screen, by how many rooms share it. On phones the first (and a lone last) room is full width. */
const LAYOUTS: Record<number, string[]> = {
  1: ['col-span-2 sm:col-span-3 sm:row-span-2'],
  2: ['col-span-2 sm:col-span-1 sm:row-span-2', 'col-span-2 sm:row-span-2'],
  3: ['col-span-2 sm:col-span-1 sm:row-span-2', 'sm:col-span-2', 'sm:col-span-2'],
  4: ['col-span-2 sm:col-span-1 sm:row-span-2', 'sm:col-span-2', '', 'col-span-2 sm:col-span-1'],
}

/**
 * A television on its walnut stand; the screen shows the rooms. Holds up to four rooms.
 * The first place is tall and shows the room's cover; the others are wide and show its photo for the TV.
 * Its width follows the height of the window (see .tv), so the screen and the stand are seen together.
 */
export function RoomTv({ rooms, products }: { rooms: Room[]; products: Product[] }) {
  const { t, pick } = useLanguage()
  const ref = useRef<HTMLDivElement>(null)

  // The pictures come on one after another the first time the screen is seen. They are on by
  // default, so the photos are never left dark if this does not run.
  useEffect(() => {
    const screen = ref.current
    if (!screen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        screen.querySelectorAll('.tv-off').forEach((shade, index) => {
          shade.animate([{ opacity: 0.9 }, { opacity: 0.9, offset: 0.2 }, { opacity: 0.3, offset: 0.3 }, { opacity: 0.6, offset: 0.4 }, { opacity: 0 }], {
            duration: 1100,
            delay: index * 220,
            fill: 'backwards',
            easing: 'ease-out',
          })
        })
      },
      { threshold: 0.15 },
    )
    observer.observe(screen)
    return () => observer.disconnect()
  }, [])

  const layout = LAYOUTS[rooms.length] ?? LAYOUTS[4]
  return (
    <div className="tv-wall relative">
      <div className="relative pb-5">
        <div ref={ref} className="tv">
          <div className="tv-screen grid grid-cols-2 gap-1.5 p-1.5 sm:h-full sm:grid-cols-[1.12fr_1.3fr_1fr] sm:grid-rows-[repeat(2,minmax(0,1fr))] sm:gap-2 sm:p-2">
            {rooms.map((room, index) => (
              <Link key={room.slug} to={`/showroom?room=${room.slug}`} className={`group relative block min-w-0 rounded-[10px] hover:z-10 focus-visible:z-10 ${layout[index]}`}>
                <div className="media-frame pop-out h-36 rounded-[10px] sm:h-full">
                  <Img photo={(index ? (room.tv ?? room.top?.photo) : undefined) ?? room.cover} focus={index && !room.tv ? room.top?.focus : undefined} alt="" sizes={layout[index].includes('sm:col-span-2') ? '(min-width: 640px) 60vw, 50vw' : '(min-width: 640px) 34vw, 100vw'} className="absolute inset-0" />
                  <span aria-hidden="true" className="tv-off" />
                  <HoverDetails action={t.footer.explore} className="pb-[4.5rem]">
                    <p className="max-w-sm font-semibold leading-snug lg:text-lg">{pick(room.tagline)}</p>
                  </HoverDetails>
                  <div className="tv-label">
                    <h3 className="h-title text-sm sm:text-lg ">{pick(room.name)}</h3>
                    <p className="whitespace-nowrap text-[13px] text-white/90 sm:text-sm">{t.common.pieces(products.filter((product) => product.room === room.slug).length)}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
        <LampArt className="absolute bottom-0 left-[.5%] hidden h-[66%] max-w-[110px] xl:block" />
        <PlantArt className="absolute bottom-0 right-[.5%] hidden h-[52%] max-w-[112px] xl:block" />
        <span aria-hidden="true" className="absolute bottom-0 left-1/2 h-2.5 w-[34%] -translate-x-1/2 rounded-t-[4px] bg-gradient-to-b from-[#3a3634] to-[#141211]" />
      </div>
      {/* The long walnut stand, with two doors, an open middle and wooden legs. */}
      <div aria-hidden="true" className="relative pb-6 sm:pb-8">
        <span className="tv-leg left-[7%]" />
        <span className="tv-leg right-[7%] -scale-x-100" />
        <div className="tv-table">
          <span />
          <span className="tv-brand">ANIKA</span>
          <span />
        </div>
      </div>
    </div>
  )
}
