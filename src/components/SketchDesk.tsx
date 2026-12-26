import { useEffect, useRef } from 'react'
import { useChatAside } from '../hooks/useChatAside'
import { useLanguage } from '../i18n'
import { playInView } from '../lib/playInView'
import { ContactActions } from './ContactActions'

/** A pencil drawing of a room on paper, as a customer might bring it. Decoration only. */
function Sketch() {
  const paperRef = useRef<HTMLDivElement>(null)

  // The room is drawn line by line. Every path has the length 1, so one dash can uncover it.
  useEffect(() => {
    const paper = paperRef.current
    if (!paper) return undefined
    const lines = [...paper.querySelectorAll('path')].map((element, index) => ({
      element,
      frames: [
        { strokeDasharray: '1 1.1', strokeDashoffset: 1.05 },
        { strokeDasharray: '1 1.1', strokeDashoffset: 0 },
      ],
      delay: 200 + index * 260,
      time: 900,
      easing: 'ease-in-out',
    }))
    return playInView(paper, lines, 0.4)
  }, [])

  return (
    <div ref={paperRef} aria-hidden="true" className="sketch">
      <svg viewBox="0 0 440 310" fill="none" stroke="#4c4a49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="block w-full">
        <filter id="pencil" x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="8" />
          <feDisplacementMap in="SourceGraphic" scale="3" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <g filter="url(#pencil)">
          {/* Room: corner and floor. */}
          <path pathLength={1} d="M96 20v182M96 202 18 262M94 203h326" strokeWidth="1.4" opacity=".7" />
          {/* Window. */}
          <path pathLength={1} d="M136 38h84v78h-84zM178 38v78M136 77h84M130 117h96" />
          <path pathLength={1} d="m146 66 14-16M190 104l18-20" strokeWidth="1.2" opacity=".6" />
          {/* Bookcase with the logo's round corner. */}
          <path pathLength={1} d="M292 212V44h70q38 0 38 38v130zM292 92h108M292 132h108M292 172h108M346 172v40" strokeWidth="2.6" />
          <path pathLength={1} d="M302 92V62h8v30M313 92V58h9v34M326 92l8-28 7 2-7 26M352 132v-22h16v22M374 132v-14h14v14M304 132v-26h7v26M314 132v-30h8v30M306 172v-18h30v18M362 172v-28h8v28M373 172v-24h9v24" strokeWidth="1.5" />
          <path pathLength={1} d="M338 190v6M354 190v6" />
          {/* Long bench seat with cushions. */}
          <path pathLength={1} d="M120 188h150v14H120zM128 202v28M262 202v28M120 188l-12 10v14l12-10M108 212v26" strokeWidth="2.4" />
          <path pathLength={1} d="M132 188c-4-30 2-34 20-34s22 6 19 34M178 188c-3-26 4-32 20-32s20 8 18 32" />
          {/* Pencil shading. */}
          <path pathLength={1} d="m126 244 12-10M142 246l14-14M160 247l16-16M180 247l16-16M200 247l16-16M220 247l16-16M240 246l14-14M300 228l12-12M318 230l14-14M338 231l14-14M358 230l14-14M378 228l12-12" strokeWidth="1.2" opacity=".55" />
          {/* Measuring lines without numbers. */}
          <path pathLength={1} d="M292 268h108M292 260v16M400 260v16M416 44v168M409 44h14M409 212h14" stroke="#a92b2c" strokeWidth="1.6" />
        </g>
      </svg>
      <span className="pencil" />
    </div>
  )
}

/** End of the About page: a desk with a drawing on it, and the ways to send one to the shop. */
export function SketchDesk() {
  const { t } = useLanguage()
  const deskRef = useChatAside<HTMLDivElement>()
  return (
    <div ref={deskRef} className="desk">
      <div>
        <h2 className="text-[1.9rem] font-extrabold leading-tight tracking-tight [text-wrap:balance] sm:text-4xl lg:text-5xl">{t.about.ctaTitle}</h2>
        <p className="mt-4 max-w-md text-[17px] leading-relaxed lg:text-lg">{t.about.ctaLead}</p>
        <div className="mt-7 max-sm:[&_.btn]:px-0.5 max-[400px]:[&_.btn]:gap-1 max-[400px]:[&_.btn]:text-[13px] max-[350px]:[&_.btn_svg]:hidden md:max-xl:[&_.btn]:px-3 md:max-xl:[&_.btn]:text-sm md:max-lg:[&_.btn]:gap-1.5 md:max-lg:[&_.btn]:px-2">
          <ContactActions channels={['call', 'telegram', 'whatsapp']} />
        </div>
      </div>
      <Sketch />
    </div>
  )
}
