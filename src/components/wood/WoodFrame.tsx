import type { ReactNode } from 'react'

/** A carved wooden frame with the logo's arch. Keeps bright photos from melting into the white page. */
export function WoodFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`wood-frame ${className}`}>
      <div className="wood-frame-inner">{children}</div>
    </div>
  )
}
