import { useLayoutEffect, useRef, useState } from 'react'
import type { Photo } from '../data/types'

type Props = {
  photo: Photo
  alt: string
  /** Rendered width hint for the browser, e.g. "(min-width: 1024px) 33vw, 100vw". */
  sizes?: string
  /** Load immediately — only for the first image on screen. */
  eager?: boolean
  className?: string
  /** Part of the photo to keep in view when it is cut, e.g. "50% 30%". */
  focus?: string
  /**
   * Show the whole photo; a plain background runs on into what stays free in the frame, any other photo is there again, soft and out of focus.
   * `odd`: only when the frame has such a different shape that about half of the photo would be cut off.
   * `wide`: the same, but already when 30% would be cut off. */
  whole?: boolean | 'odd' | 'wide'
  onError?: () => void
}

/** Less than this part of the photo in view: it is shown whole instead. A 4:3 photo in an upright card (0.6) still fills it; furniture on white is cut much sooner, because the white runs on unseen. */
const least = (photo: Photo) => (photo.light && photo.plain ? 0.85 : 0.55)
/** A warm studio tone for white photos. */
export const TONE = 'brightness-[.85] sepia-[.16]'

const OTHER: Record<string, string> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }

export function Img({ photo, alt, sizes = '100vw', eager = false, className = '', focus, whole: wanted = false, onError }: Props) {
  const ref = useRef<HTMLImageElement>(null)
  const [cut, setCut] = useState(false)
  const shape = photo.width && photo.height ? photo.width / photo.height : 0
  const limit = wanted === 'wide' ? Math.max(0.7, least(photo)) : least(photo)
  const watch = typeof wanted === 'string' && shape > 0
  useLayoutEffect(() => {
    const frame = ref.current?.parentElement
    if (!watch || !frame) return undefined
    const measure = () => {
      const part = shape / (frame.clientWidth / frame.clientHeight)
      setCut(Math.min(part, 1 / part) < limit)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [watch, shape, limit])

  const whole = typeof wanted === 'string' ? watch && cut : wanted
  const tone = photo.light ? TONE : ''
  // Most photos are 1600 and 800 wide. The covers of phone films are smaller.
  const [small, large] = photo.width && photo.width <= 800 ? [450, photo.width] : [800, 1600]
  // The first photos, which are part of the website, also have a very small one.
  const tiny = photo.srcSm && /^\/media\/work\/[^/]+-sm\.webp$/.test(photo.srcSm) ? `${photo.srcSm.replace('-sm.', '-xs.')} 400w, ` : ''
  const img = (
    <img
      ref={ref}
      src={photo.src}
      srcSet={photo.srcSm ? `${tiny}${photo.srcSm} ${small}w, ${photo.src} ${large}w` : undefined}
      sizes={photo.srcSm ? sizes : undefined}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={`${className} ${tone} ${whole ? 'relative !object-contain' : ''}`}
      onError={onError}
      style={focus ? { objectPosition: focus } : undefined}
    />
  )
  const tall = shape < 1
  // The same place in the tree with and without the background, so the photo is not loaded again.
  return (
    <>
      {!whole ? null : photo.plain ? (
        (tall ? ['left', 'right'] : ['top', 'bottom']).map((side) => (
          <span key={side} aria-hidden="true" className={`absolute ${tone}`} style={{ inset: 0, [OTHER[side]]: '50%', background: `url("${photo.srcSm ?? photo.src}") ${side} / ${tall ? '6000% 100%' : '100% 6000%'}` }} />
        ))
      ) : (
        <img src={photo.srcSm ?? photo.src} alt="" aria-hidden="true" loading="lazy" className={`absolute inset-0 !scale-125 opacity-70 blur-2xl ${tone}`} />
      )}
      {img}
    </>
  )
}
