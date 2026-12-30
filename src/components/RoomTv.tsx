import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Product, Room } from '../data/types'
import { useLanguage } from '../i18n'
import { useMedia } from '../hooks/useMedia'
import { HOME_ROOMS } from '../lib/homePlaces'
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

/** One screen full of rooms. */
const SCREEN = 'grid w-full shrink-0 snap-start grid-cols-2 gap-1.5 p-1.5 sm:h-full sm:grid-cols-[1.12fr_1.3fr_1fr] sm:grid-rows-[repeat(2,minmax(0,1fr))] sm:gap-2 sm:p-2'

function RoomTile({ room, products, place, tall }: { room: Room; products: Product[]; place: string; tall: boolean }) {
  const { t, pick } = useLanguage()
  const phone = useMedia('(max-width: 639px)')
  const upright = useMedia('(min-width: 640px) and (orientation: portrait)')
  const own = tall ? undefined : room.top
  // A wide photo would be cut to a slice in a half place on a phone.
  const half = phone && !place.startsWith('col-span-2')
  const wide = tall || half ? undefined : room.tv
  const photo = wide ?? (half ? undefined : own?.photo) ?? room.cover
  return (
    <Link to={`/showroom?room=${room.slug}`} className={`group relative block min-w-0 rounded-[10px] hover:z-10 focus-visible:z-10 ${place}`}>
      <div className="media-frame pop-out h-36 rounded-[10px] sm:h-full">
        <Img photo={photo} whole={(upright && wide?.plain) || (photo.light && 'odd')} focus={wide || half ? undefined : own?.focus} alt="" sizes={place.includes('sm:col-span-2') ? '(min-width: 640px) 60vw, 50vw' : '(min-width: 640px) 34vw, 100vw'} className="absolute inset-0" />
        <span aria-hidden="true" className="tv-off" />
        <HoverDetails action={t.footer.explore} className="pb-[4.5rem]">
          <p className="max-w-sm font-semibold leading-snug lg:text-lg">{pick(room.tagline)}</p>
        </HoverDetails>
        <div className="tv-label">
          <h3 className="h-title text-sm sm:text-lg flat:!text-sm">{pick(room.name)}</h3>
          <p className="whitespace-nowrap text-[13px] text-white/90 sm:text-sm">{t.common.pieces(products.filter((product) => product.room === room.slug).length)}</p>
        </div>
      </div>
    </Link>
  )
}

/** A room that has the last screen for itself: its photos, and its words in large letters beside them. */
function LoneRoom({ room, products }: { room: Room; products: Product[] }) {
  const { t, pick } = useLanguage()
  const own = products.filter((product) => product.room === room.slug)
  const second = own.flatMap((product) => product.photos).find((photo) => photo.src !== room.cover.src)
  const frame = 'media-frame min-w-0 rounded-[10px] max-sm:h-[18.375rem]'
  return (
    <Link to={`/showroom?room=${room.slug}`} className="group grid w-full shrink-0 snap-start grid-cols-2 gap-1.5 p-1.5 focus-visible:ring-inset sm:h-full sm:grid-cols-[1fr_1fr_1.4fr] sm:grid-rows-[minmax(0,1fr)] sm:gap-2 sm:p-2">
      <div className={`${frame} ${second ? '' : 'col-span-2'}`}>
        <Img photo={room.cover} whole={room.cover.light && 'odd'} alt="" sizes="(min-width: 640px) 34vw, 50vw" />
      </div>
      {second && (
        <div className={frame}>
          <Img photo={second} whole={second.light && 'odd'} alt="" sizes="(min-width: 640px) 34vw, 50vw" />
        </div>
      )}
      <div className="tv-words col-span-2 sm:col-span-1">
        <div>
          <h3 className="h-title text-xl sm:text-3xl lg:text-5xl">{pick(room.name)}</h3>
          <p className="mt-1 text-[15px] leading-snug text-white/90 sm:mt-3 lg:text-xl lg:leading-relaxed">{pick(room.tagline)}</p>
        </div>
        <p className="mt-3 inline-flex items-center gap-2 self-start rounded-ui bg-brand px-4 py-2 text-[15px] font-semibold transition-colors group-hover:bg-white group-hover:text-brand sm:mt-6 lg:px-6 lg:py-3">
          {t.footer.explore} <ArrowRight size={18} aria-hidden="true" />
        </p>
      </div>
    </Link>
  )
}

/**
 * A television on its walnut stand; the screen shows the rooms, four at a time. More rooms are on the next screen: slide it, or press the arrow.
 * The first place is tall and shows the room's cover; the others are wide and show its photo for the TV.
 * Its width follows the height of the window (see .tv), so the screen and the stand are seen together.
 */
export function RoomTv({ rooms, products }: { rooms: Room[]; products: Product[] }) {
  const { t } = useLanguage()
  const ref = useRef<HTMLDivElement>(null)
  const slider = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const screens = Array.from({ length: Math.ceil(rooms.length / HOME_ROOMS) }, (_, index) => rooms.slice(index * HOME_ROOMS, (index + 1) * HOME_ROOMS))
  const follow = () => {
    const box = slider.current
    if (box) setAt(Math.round(box.scrollLeft / box.clientWidth))
  }
  const slide = (step: number, byKeyboard: boolean) => {
    const box = slider.current
    // The arrow may be gone on the next screen, so the keyboard goes on with the first room there.
    if (byKeyboard) {
      const screen = box?.children[at + step]
      const link = screen?.matches('a') ? screen : screen?.querySelector('a')
      ;(link as HTMLElement | null | undefined)?.focus({ preventScroll: true })
    }
    box?.scrollTo({ left: (at + step) * box.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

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

  return (
    <div className="tv-wall relative">
      <div className="relative pb-5">
        <div ref={ref} className="tv">
          <div className="tv-screen relative sm:h-full">
            <div ref={slider} onScroll={follow} className="tv-slider">
              {screens.map((group) =>
                group.length === 1 && screens.length > 1 ? (
                  <LoneRoom key={group[0].slug} room={group[0]} products={products} />
                ) : (
                  <div key={group[0].slug} className={SCREEN}>
                    {group.map((room, index) => (
                      <RoomTile key={room.slug} room={room} products={products} tall={index === 0} place={(LAYOUTS[group.length] ?? LAYOUTS[4])[index]} />
                    ))}
                  </div>
                ),
              )}
            </div>
          </div>
          {screens.length > 1 && (
            <>
              <button type="button" onClick={(event) => slide(-1, event.detail === 0)} aria-label={t.common.previous} className={`tv-arrow left-0 -translate-x-1/4 sm:-translate-x-1/3 ${at === 0 ? 'tv-arrow-off' : ''}`}>
                <ChevronLeft size={24} aria-hidden="true" />
              </button>
              <button type="button" onClick={(event) => slide(1, event.detail === 0)} aria-label={t.common.next} className={`tv-arrow right-0 translate-x-1/4 sm:translate-x-1/3 ${at === screens.length - 1 ? 'tv-arrow-off' : ''}`}>
                <ChevronRight size={24} aria-hidden="true" />
              </button>
            </>
          )}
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
