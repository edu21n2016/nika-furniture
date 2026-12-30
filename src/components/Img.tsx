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
  /** Show the whole photo; a plain background runs on into what stays free in the frame, any other photo is there again, soft and out of focus. */
  whole?: boolean
  onError?: () => void
}

const OTHER: Record<string, string> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }

export function Img({ photo, alt, sizes = '100vw', eager = false, className, focus, whole = false, onError }: Props) {
  const img = (
    <img
      src={photo.src}
      srcSet={photo.srcSm ? `${photo.srcSm} 800w, ${photo.src} 1600w` : undefined}
      sizes={photo.srcSm ? sizes : undefined}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={whole ? `${className ?? ''} relative !object-contain` : className}
      onError={onError}
      style={focus ? { objectPosition: focus } : undefined}
    />
  )
  if (!whole) return img
  const tall = (photo.width ?? 1) < (photo.height ?? 0)
  return (
    <>
      {photo.plain ? (
        (tall ? ['left', 'right'] : ['top', 'bottom']).map((side) => (
          <span key={side} aria-hidden="true" className="absolute" style={{ inset: 0, [OTHER[side]]: '50%', background: `url("${photo.srcSm ?? photo.src}") ${side} / ${tall ? '6000% 100%' : '100% 6000%'}` }} />
        ))
      ) : (
        <img src={photo.srcSm ?? photo.src} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 !scale-125 opacity-70 blur-2xl" />
      )}
      {img}
    </>
  )
}
