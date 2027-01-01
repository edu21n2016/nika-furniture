import { useEffect, useRef } from 'react'
import type { Localized, Room } from '../data/types'
import { Check } from 'lucide-react'
import { useLanguage } from '../i18n'
import { playInView } from '../lib/playInView'

/** Pencil lines for each room, on a 120 × 86 paper. A room without its own drawing gets the made-to-measure chair. */
const SKETCHES: Record<string, string[]> = {
  bedroom: ['M14 50V20q0-4 4-4h84q4 0 4 4v30M36 16v20M60 16v34M84 16v20', 'M26 50c-3-11 2-14 15-14s16 3 13 14M66 50c-3-11 2-14 15-14s16 3 13 14', 'M9 50h102v18H9zM9 58h102M15 68v9M105 68v9'],
  kitchen: ['M14 10h30v24H14zM76 10h30v24H76zM44 10h32M29 10v24M91 10v24', 'M10 48h100v5H10zM14 53v24h92V53M37 53v24M60 53v24M83 53v24', 'M56 48V36q0-5 5-5t5 5M18 58h15M42 58h13M65 58h13M88 58h13'],
  living: ['M26 10h68v38H26zM30 14h60v30H30z', 'M10 58h100v15H10zM43 58v15M77 58v15', 'M16 73v6M104 73v6M24 65h6M57 65h6M90 65h6M54 48h12'],
  office: ['M6 44h108v5H6zM12 49v28M80 49v28h28V49M80 58h28M80 67h28', 'M22 14h44v24H22zM44 38v6M34 44h20', 'M82 44V20h22v24M82 32h22M88 20v12M94 20v12M92 53h5M92 62h5M92 71h5'],
  custom: ['M34 78V9h52v69M40 78V15h40v63', 'M46 22h28v22H46zM46 51h28v20H46z', 'M74 47h-5M28 78h64'],
}
const MEASURED = ['M48 9l5 38M53 47h33v5H53zM56 9l5 38M48 9h8', 'M55 52l-4 25M84 52l3 25M61 32h24v15']
const MEASURES = 'M32 9v68M28 9h8M28 77h8M51 84h36M51 80v7M87 80v7'
/** Width and height of the other drawings, drawn when one is chosen. */
const CHOSEN_MEASURES = 'M9 86h102M9 82v7M111 82v7M4 11v66M1 11h6M1 77h6'

export function Sketch({ slug }: { slug: string }) {
  const lines = SKETCHES[slug]
  return (
    <svg viewBox="0 0 120 90" fill="none" stroke="#4c4a49" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mx-auto block w-full max-w-[8.5rem]">
      <filter id={`pencil-${slug}`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="5" />
        <feDisplacementMap in="SourceGraphic" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <g filter={`url(#pencil-${slug})`}>
        {(lines ?? MEASURED).map((d) => (
          <path key={d} pathLength={1} d={d} />
        ))}
        {lines ? <path pathLength={1} d={CHOSEN_MEASURES} stroke="#a92b2c" strokeWidth="1.3" className="order-measure" /> : <path pathLength={1} d={MEASURES} stroke="#a92b2c" strokeWidth="1.3" />}
      </g>
    </svg>
  )
}

type Props = { rooms: (Pick<Room, 'slug'> & { name: Localized })[]; legend: string; hint: string; value: string; onChange: (slug: string) => void }

/** What the visitor is looking for, as pencil drawings on cards, each with a circle to tick. A red pencil circles the chosen one; a second tap takes it away. */
export function OrderSketches({ rooms, legend, hint, value, onChange }: Props) {
  const { pick } = useLanguage()
  const listRef = useRef<HTMLDivElement>(null)

  // The drawings appear line by line when the paper is first seen.
  useEffect(() => {
    const list = listRef.current
    if (!list || !rooms.length) return undefined
    const frames = [
      { strokeDasharray: '1 1.1', strokeDashoffset: 1.05 },
      { strokeDasharray: '1 1.1', strokeDashoffset: 0 },
    ]
    const moves = [...list.querySelectorAll('.order-pick')].flatMap((card) =>
      [...card.querySelectorAll('g path:not(.order-measure)')].map((element, index) => ({ element, frames, delay: index * 140, time: 500, easing: 'ease-in-out' })),
    )
    return playInView(list, moves, 0.4)
  }, [rooms.length])

  return (
    <fieldset>
      <legend className="field-label">
        {legend} <span className="font-semibold text-ink">{hint}</span>
      </legend>
      <div ref={listRef} className={`grid grid-cols-2 gap-3 sm:gap-4 ${rooms.length === 5 || rooms.length === 6 ? 'sm:grid-cols-3' : 'sm:grid-cols-4 lg:max-xl:grid-cols-2'}`}>
        {rooms.map((room) => (
          <label key={room.slug} className="order-pick">
            <input type="radio" name="room" value={room.slug} checked={value === room.slug} onChange={() => onChange(room.slug)} onClick={() => value === room.slug && onChange('')} className="peer sr-only" />
            <Sketch slug={room.slug} />
            <span aria-hidden="true" className="order-tick">
              <Check size={15} strokeWidth={3.5} />
            </span>
            <span className="mt-1.5 block text-sm font-semibold leading-tight">{pick(room.name)}</span>
            <svg viewBox="0 0 200 160" preserveAspectRatio="none" fill="none" aria-hidden="true" className="red-pencil">
              <path pathLength={1} d="M126 8C66 0 14 10 7 56c-6 44-3 82 34 92 38 9 96 9 126 1 32-10 33-52 28-96C189 14 142 4 88 10 70 12 54 16 40 25" />
            </svg>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
