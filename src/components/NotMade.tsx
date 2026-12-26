import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { getRooms } from '../data/api'
import { useApi } from '../hooks/useApi'
import { useLanguage } from '../i18n'
import { playInView } from '../lib/playInView'
import { Sketch } from './OrderSketches'

/** A pencil chair with one leg missing. The red pencil draws where the leg should be. */
const CHAIR = [
  'M126 26 134 150M146 26 153 150M126 26h20M218 26 212 150M238 26 231 150M218 26h20',
  'M146 40h72M147 56h70M148 86h68M149 100h66M165 56v30M182 56v30M199 56v30',
  'M116 150h132l22 34H94zM94 184v13h176v-13',
  'M102 197 98 284h15l5-87M136 197l-2 46h11l1-46M219 197l1 46h11l-1-46M118 226h16M220 226h9',
]
const MISSING = ['M250 197 254 284h15l-4-87', 'M241 300c-9-50-5-108 22-110 30-2 31 64 21 108-5 17-33 19-45 1']

/** For an address that leads nowhere: a drawing that is not finished, and the ways on. */
export function NotMade({ title, lead }: { title: string; lead: string }) {
  const { t, pick } = useLanguage()
  const { data: rooms } = useApi(getRooms)
  const paperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return undefined
    const moves = [...paper.querySelectorAll('path')].map((element, index) => ({
      element,
      frames: [
        { strokeDasharray: '1 1.1', strokeDashoffset: 1.05 },
        { strokeDasharray: '1 1.1', strokeDashoffset: 0 },
      ],
      delay: 250 + index * 300 + (index >= CHAIR.length ? 250 : 0),
      time: 700,
      easing: 'ease-in-out',
    }))
    return playInView(paper, moves, 0.3)
  }, [])

  return (
    <section className="container-site pb-14 pt-[100px] lg:pb-[70px] lg:pt-[116px]">
      <div className="desk">
        <div>
          <h1 className="text-[2rem] font-extrabold leading-tight tracking-tight [text-wrap:balance] sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed lg:text-lg">{lead}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/showroom" className="btn btn-primary">
              {t.nav.showroom} <ArrowRight size={16} />
            </Link>
            <Link to="/contact" className="btn btn-light">
              {t.nav.cta}
            </Link>
          </div>
        </div>
        <div ref={paperRef} aria-hidden="true" className="sketch !max-w-[25rem]">
          <svg viewBox="0 0 364 316" fill="none" stroke="#4c4a49" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="mx-auto block max-h-[42svh] w-full">
            <filter id="pencil-chair" x="-2%" y="-2%" width="104%" height="104%">
              <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" />
              <feDisplacementMap in="SourceGraphic" scale="3" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <g filter="url(#pencil-chair)">
              {CHAIR.map((d) => (
                <path key={d} pathLength={1} d={d} />
              ))}
              {MISSING.map((d, index) => (
                <path key={d} pathLength={1} d={d} stroke="#a92b2c" strokeWidth={index ? 3 : 1.6} opacity={index ? 0.85 : 0.6} />
              ))}
            </g>
          </svg>
          <span className="pencil" />
        </div>
      </div>
      {rooms && (
        <nav aria-label={t.nav.browseRooms} className="mt-10">
          <h2 className="h-title text-xl">{t.nav.browseRooms}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {rooms.map((room) => (
              <li key={room.slug}>
                <Link to={`/showroom?room=${room.slug}`} className="room-paper">
                  <Sketch slug={room.slug} />
                  <span className="mt-2 block font-semibold leading-tight">{pick(room.name)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </section>
  )
}
