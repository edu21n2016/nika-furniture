import type { ReactNode } from 'react'

/** A live-edge board hanging on two ropes from a wooden rail. Text on it is light. */
export function WoodSign({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate pt-16 text-white sm:pt-24">
      {/* Roughens the straight edges of the board so it looks cut from a trunk. */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="live-edge" x="-3%" y="-6%" width="106%" height="112%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.014" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="34" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div aria-hidden="true" className="wood-rail absolute inset-x-0 top-0 h-3.5" />
      <div aria-hidden="true" className="wood-board absolute inset-x-1 bottom-0 top-16 -z-10 sm:top-24" />
      {['left-[12%]', 'right-[12%]'].map((side) => (
        <div key={side} aria-hidden="true" className={`absolute -top-1 ${side} h-[5.75rem] w-3.5 sm:h-32`}>
          <span className="absolute -bottom-1.5 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full bg-[#1d0e06]" />
          <span className="rope absolute inset-0" />
        </div>
      ))}
      <div className="px-7 pb-14 pt-14 sm:px-14 sm:pb-20 sm:pt-16 lg:px-20">{children}</div>
    </div>
  )
}
