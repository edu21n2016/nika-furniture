import type { ReactNode } from 'react'

/**
 * A title cut into the bottom-left corner of a photo, the same shape as the home hero.
 * Place inside a `relative` box around the photo. It takes the colour of the section
 * behind it (--surface), so the photo itself looks carved.
 */
export function PhotoCaption({ children, large = false }: { children: ReactNode; large?: boolean }) {
  return (
    <div className={`absolute -bottom-px -left-px max-w-[90%] bg-[var(--surface)] ${large ? 'rounded-tr-[3rem] pr-10 pt-5 sm:pr-14' : 'rounded-tr-[1.5rem] pr-4 pt-2 sm:rounded-tr-[1.75rem] sm:pr-6 sm:pt-3'}`}>{children}</div>
  )
}
