import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'

/**
 * Details that slide up over the lower part of a card's photo under the mouse or on keyboard focus.
 * The photo stays sharp. Place it inside a `.media-frame` in a `group` link. Touch screens never
 * show it, so the card must repeat the details in a `.touch-only` line.
 */
export function HoverDetails({ action, className = '', children }: { action: string; className?: string; children: ReactNode }) {
  return (
    <div aria-hidden="true" className="hover-details">
      <div className={className}>
        {children}
        <p className="mt-3 inline-flex items-center gap-2 rounded-ui bg-brand px-4 py-2 text-[15px] font-semibold shadow-lg">
          {action} <ArrowRight size={18} />
        </p>
      </div>
    </div>
  )
}
