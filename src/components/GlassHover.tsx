import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'

/**
 * A sheet of smoked glass that slides over a card's photo under the mouse or on keyboard focus.
 * Place it inside a `.media-frame` in a `group` link. Touch screens have no hover and never show it,
 * so it may only repeat things that are also on the page the card opens.
 */
export function GlassHover({ action, children }: { action: string; children: ReactNode }) {
  return (
    <div aria-hidden="true" className="glass-hover">
      <div className="space-y-3">{children}</div>
      <p className="mt-5 inline-flex items-center gap-2 border-t border-white/25 pt-4 font-semibold">
        {action} <ArrowRight size={18} />
      </p>
    </div>
  )
}
