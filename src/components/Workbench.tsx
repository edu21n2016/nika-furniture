import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n'
import { playInView, type Move } from '../lib/playInView'
import { BENCH_PARTS } from './benchParts'

const STAGES = ['boards', 'making', 'chair'] as const

/** Where a part comes from, in shares of one third of the bench, and when (ms) after its stage begins. */
const ENTRANCES: Record<string, { x?: number; y?: number; at: number }> = {
  'boards-boards': { y: -0.12, at: 0 },
  'boards-log': { y: -0.2, at: 350 },
  'boards-saw': { x: -0.12, at: 700 },
  // The chair is put together: two sides, the seat, the back.
  'making-left': { x: -0.2, at: 0 },
  'making-right': { x: 0.2, at: 0 },
  'making-seat': { y: -0.24, at: 400 },
  'making-back': { y: -0.2, at: 800 },
  'making-saw': { x: 0.14, at: 1100 },
  'making-slats': { x: 0.14, at: 1300 },
  'making-curls': { at: 2100 },
  'chair-wood': { y: -0.14, at: 0 },
  'chair-seatpad': { y: -0.24, at: 450 },
  'chair-backpad': { y: -0.18, at: 750 },
  'chair-pillow': { y: -0.2, at: 1100 },
  'chair-table': { x: 0.12, at: 1400 },
  'chair-plant': { y: 0.03, at: 1600 },
}
/** When each stage begins if the three stand side by side. Below each other, each begins when it is seen. */
const STAGE_START = [0, 800, 2000]

function movesFor(stage: Element, start: number): Move[] {
  const wide = stage.clientWidth
  return [...stage.querySelectorAll<HTMLElement>('[data-part]')].map((element) => {
    const name = element.dataset.part!
    if (name.endsWith('shadow')) return { element, frames: [{ opacity: 0 }, { opacity: 1 }], delay: start + 350, time: 1300 }
    if (name === 'making-plane') {
      // Three strokes of the plane. The shavings appear while it works.
      const stroke = `translateX(${wide * 0.12}px)`
      const frames = [{ opacity: 0, transform: 'none' }, { opacity: 1, transform: 'none', offset: 0.1 }, ...[0.25, 0.55, 0.85].flatMap((at) => [{ transform: stroke, offset: at }, { transform: 'none', offset: at + 0.15 }])]
      return { element, frames, delay: start + 1300, time: 2600, easing: 'linear' }
    }
    if (name === 'making-blade') {
      // The electric saw arrives with its foot, then comes down through the wood twice.
      const down = `translateY(${wide * 0.042}px)`
      const frames = [{ opacity: 0, transform: `translateX(${wide * 0.14}px)` }, { opacity: 1, transform: 'none', offset: 0.18 }, ...[0.4, 0.72].flatMap((at) => [{ transform: 'none', offset: at }, { transform: down, offset: at + 0.09 }, { transform: down, offset: at + 0.13 }, { transform: 'none', offset: at + 0.22 }]), { opacity: 1, transform: 'none' }]
      return { element, frames, delay: start + 1100, time: 3200, easing: 'linear' }
    }
    const { x = 0, y = 0, at } = ENTRANCES[name]
    const frames = [{ opacity: 0, transform: `translate(${x * wide}px, ${y * wide}px)` }, { opacity: 1, offset: 0.45 }, { opacity: 1, transform: 'none' }]
    return { element, frames, delay: start + at, time: 650 }
  })
}

/**
 * The shop's story on one long workbench: raw boards, a chair in the making, the finished chair.
 * On phones the stops stand one below the other, and each shows its own third of the bench picture.
 */
export function Workbench() {
  const { t } = useLanguage()
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list) return undefined
    const stages = [...list.querySelectorAll('.workbench-part')]
    const sideBySide = window.matchMedia('(min-width: 640px)').matches
    if (sideBySide) return playInView(list, stages.flatMap((stage, index) => movesFor(stage, STAGE_START[index])), 0.4)
    const stops = stages.map((stage) => playInView(stage, movesFor(stage, 0), 0.45))
    return () => stops.forEach((stop) => stop())
  }, [])

  return (
    <div className="workbench-stand">
      {/* Side by side, the bench is one picture behind all three stops, so no joint can show. */}
      <img src="/media/bench/bench.webp" alt="" loading="lazy" width={3000} height={846} className="workbench-wood hidden w-full sm:block" />
      <ol ref={listRef} className="workbench">
        {t.about.story.map((stop, index) => (
          <li key={STAGES[index]}>
            <div aria-hidden="true" className="workbench-part">
              <img src="/media/bench/bench.webp" alt="" loading="lazy" width={3000} height={846} style={{ left: `${-100 * index}%` }} className="workbench-wood w-[300%] sm:hidden" />
              <div className="absolute inset-x-0 top-0 aspect-[1000/846]">
                {BENCH_PARTS[STAGES[index]].map((part) => {
                  const name = `${STAGES[index]}-${part.name}`
                  return (
                    <img
                      key={name}
                      data-part={name}
                      src={`/media/bench/${name}.webp`}
                      alt=""
                      width={part.size[0]}
                      height={part.size[1]}
                      style={{ left: `${part.left}%`, top: `${part.top}%`, width: `${part.width}%` }}
                      className="absolute h-auto max-w-none"
                    />
                  )
                })}
              </div>
            </div>
            <div className="px-1 pt-5 sm:px-4 lg:px-10 lg:pt-6">
              <h3 className="h-title text-2xl lg:text-3xl">{stop.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-muted lg:text-[17px]">{stop.text}</p>
              {index === STAGES.length - 1 && (
                <Link to="/showroom" className="btn btn-outline mt-5 md:max-lg:px-4 md:max-lg:text-sm">
                  {t.home.viewAll}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
