// The parts that the furniture list and the video list share.
import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Eye, EyeOff, ListOrdered } from 'lucide-react'
import { useAdminText } from './parts'
import type { Status } from './types'

/** What a form tells the list after saving. `to`: where visitors see it. */
export type Saved = { note: 'savedPublished' | 'savedDraft' | 'deleted'; to?: string }

export function SavedNote() {
  const a = useAdminText()
  const saved = useLocation().state as Saved | null
  if (!saved) return null
  return (
    <p role="status" className="mt-5 flex flex-wrap items-center gap-x-4 rounded-[6px] border-l-4 border-[#3c9a62] bg-card px-4 py-1.5 font-semibold">
      <span className="py-2">{a[saved.note]}</span>
      {saved.to && saved.note === 'savedPublished' && (
        <a href={saved.to} target="_blank" rel="noreferrer" className="py-2 text-accent underline underline-offset-4">
          {a.see}
        </a>
      )}
    </p>
  )
}

export function ShowButton({ status, name, busy, onPress }: { status: Status; name: string; busy: boolean; onPress: () => void }) {
  const a = useAdminText()
  const word = status === 'published' ? a.hide : a.publish
  return (
    <button type="button" disabled={busy} onClick={onPress} aria-label={`${word}: ${name}`} className="flex min-h-14 min-w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-ui px-2 text-xs font-semibold text-ink-soft transition-colors hover:bg-mist hover:text-accent disabled:opacity-40">
      {status === 'published' ? <EyeOff size={20} /> : <Eye size={20} />}
      {word}
    </button>
  )
}

export function OrderButton({ onPress }: { onPress: () => void }) {
  const a = useAdminText()
  return (
    <p className="mt-6 text-center">
      <button
        type="button"
        onClick={() => {
          onPress()
          window.scrollTo({ top: 0, behavior: 'instant' })
        }}
        className="btn btn-outline"
      >
        <ListOrdered size={18} /> {a.order}
      </button>
    </p>
  )
}

export const Waiting = () => (
  <div className="mt-5 grid gap-2.5" aria-hidden="true">
    {[0, 1, 2, 3].map((line) => (
      <div key={line} className="skeleton h-24 rounded-[6px]" />
    ))}
  </div>
)

export const Thumb = ({ children }: { children: ReactNode }) => <span className="media-frame grid h-16 w-20 shrink-0 place-items-center text-ink-muted sm:h-20 sm:w-28">{children}</span>

/** Older ones stay in the list, a page at a time. */
export function MoreButton({ onPress }: { onPress: () => void }) {
  const a = useAdminText()
  return (
    <p className="mt-6 text-center">
      <button type="button" onClick={onPress} className="btn btn-outline">
        {a.showMore}
      </button>
    </p>
  )
}
