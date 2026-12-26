import { useEffect, useState, type RefObject } from 'react'

/** Films move silently only when the visitor has not asked for less motion or less data, and the line is fast. */
function previewAllowed() {
  const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !line?.saveData && !/2g|3g/.test(line?.effectiveType ?? '')
}

/**
 * True while a film should move by itself: `auto` when most of it is on the screen; the others under a resting
 * mouse, or on a touch screen while they pass the middle of the screen.
 */
export function usePreview(ref: RefObject<HTMLElement | null>, auto: boolean, enabled: boolean) {
  const [active, setActive] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element || !enabled || !previewAllowed()) return undefined
    let stop: () => void
    if (auto || window.matchMedia('(hover: none)').matches) {
      const observer = new IntersectionObserver((entries) => setActive(entries[entries.length - 1].isIntersecting), auto ? { threshold: 0.5 } : { rootMargin: '-45% 0px -45% 0px' })
      observer.observe(element)
      stop = () => observer.disconnect()
    } else {
      let timer = 0
      const enter = () => (timer = window.setTimeout(() => setActive(true), 150))
      const leave = () => {
        window.clearTimeout(timer)
        setActive(false)
      }
      element.addEventListener('mouseenter', enter)
      element.addEventListener('mouseleave', leave)
      stop = () => {
        window.clearTimeout(timer)
        element.removeEventListener('mouseenter', enter)
        element.removeEventListener('mouseleave', leave)
      }
    }
    return () => {
      stop()
      setActive(false)
    }
  }, [ref, auto, enabled])
  return active
}

const SECONDS = 10
const ROUNDS = 3

/** The first seconds of a film without sound, over its cover. After three rounds it rests on the cover again. */
export function FilmPreview({ src }: { src: string }) {
  const [round, setRound] = useState(0)
  const [seen, setSeen] = useState(false)
  if (round >= ROUNDS) return null
  const again = (film: HTMLVideoElement) => {
    setRound(round + 1)
    if (round + 1 >= ROUNDS) return
    film.currentTime = 0
    void film.play().catch(() => undefined)
  }
  return (
    <video
      src={src}
      muted
      autoPlay
      playsInline
      disablePictureInPicture
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => setSeen(true)}
      onTimeUpdate={({ currentTarget }) => currentTarget.currentTime > SECONDS && again(currentTarget)}
      onEnded={({ currentTarget }) => again(currentTarget)}
      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${seen ? '' : 'opacity-0'}`}
    />
  )
}
