import type { Photo } from '../data/types'

type Props = {
  photo: Photo
  alt: string
  /** Rendered width hint for the browser, e.g. "(min-width: 1024px) 33vw, 100vw". */
  sizes?: string
  /** Load immediately — only for the first image on screen. */
  eager?: boolean
  className?: string
}

export function Img({ photo, alt, sizes = '100vw', eager = false, className }: Props) {
  return (
    <img
      src={photo.src}
      srcSet={photo.srcSm ? `${photo.srcSm} 800w, ${photo.src} 1600w` : undefined}
      sizes={photo.srcSm ? sizes : undefined}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={className}
    />
  )
}
