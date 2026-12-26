import { useEffect, useRef } from 'react'
import { useLanguage } from '../i18n'

/** What stands on each third of the bench, from left to right. */
const STAGES = ['boards', 'making', 'chair']

/**
 * The shop's story on one long workbench: raw boards, a chair in the making, the finished chair.
 * Each stop shows its own third of the bench picture, so the thirds join into one bench side by side
 * and still make sense one below the other on phones.
 */
export function Workbench() {
  const { t } = useLanguage()
  const listRef = useRef<HTMLOListElement>(null)

  // Things are set down on the bench one after the other, the first time each comes into view.
  useEffect(() => {
    const list = listRef.current
    if (!list || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const sideBySide = window.matchMedia('(min-width: 640px)').matches
    const moves = new Map<Element, Animation>()
    list.querySelectorAll('[data-stage]').forEach((item, index) => {
      const move = item.animate([{ opacity: 0, transform: 'translateY(-9%)' }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: 'none' }], {
        duration: 700,
        delay: sideBySide ? 150 + index * 450 : 100,
        easing: 'cubic-bezier(.3, 0, .3, 1)',
        fill: 'backwards',
      })
      move.pause()
      moves.set(item, move)
    })
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          moves.get(entry.target)?.play()
          observer.unobserve(entry.target)
        }
      },
      { threshold: 0.25 },
    )
    moves.forEach((_, item) => observer.observe(item))
    return () => {
      observer.disconnect()
      moves.forEach((move) => move.cancel())
    }
  }, [])

  return (
    <ol ref={listRef} className="workbench">
      {t.about.story.map((stop, index) => (
        <li key={STAGES[index]}>
          <div aria-hidden="true" className="workbench-part">
            <img src="/media/bench/bench.webp" alt="" loading="lazy" width={3000} height={834} style={{ left: `${-100 * index}%` }} className="workbench-wood" />
            <img src={`/media/bench/${STAGES[index]}.webp`} alt="" loading="lazy" width={1000} height={834} data-stage className="absolute left-0 top-0 h-auto w-full" />
          </div>
          <div className="px-1 pt-5 sm:px-4 lg:px-10 lg:pt-6">
            <h3 className="h-title text-2xl lg:text-3xl">{stop.title}</h3>
            <p className="mt-2 leading-relaxed text-ink-muted lg:text-[17px]">{stop.text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
