import type { ReactNode, Ref } from 'react'
import { LampArt, PlantArt } from './TvSceneArt'

/** The shop's sofa between a lamp and a plant. Words stand on its back (`children`), a pillow leans on it, and its seats are links or buttons. */
export function Sofa({ ref, children, pillow, seats }: { ref?: Ref<HTMLDivElement>; children: ReactNode; pillow: ReactNode; seats: ReactNode }) {
  return (
    <div className="flex w-full items-end justify-center gap-6 xl:gap-10">
      <div className="on-floor hidden shrink-0 lg:block">
        <LampArt className="relative h-[23rem]" />
      </div>
      <div ref={ref} className="sofa w-full max-w-4xl">
        <div className="sofa-back">
          {children}
          {pillow}
        </div>
        <div className="sofa-seats">{seats}</div>
        <span aria-hidden="true" className="sofa-arm left-0" />
        <span aria-hidden="true" className="sofa-arm sofa-arm-right right-0" />
        <span aria-hidden="true" className="sofa-base" />
        <span aria-hidden="true" className="sofa-leg left-[7%]" />
        <span aria-hidden="true" className="sofa-leg right-[7%] -scale-x-100" />
      </div>
      <div className="on-floor hidden shrink-0 lg:block">
        <PlantArt className="relative h-[17rem] overflow-visible" />
      </div>
    </div>
  )
}
