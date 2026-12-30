// The parts that the furniture list and the video list share.
import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, ListOrdered, Trash2 } from 'lucide-react'
import { useAdminText } from './parts'
import type { Status } from './types'

/** What a form tells the list after saving. `to`: where visitors see it. */
export type Saved = { note: 'savedPublished' | 'savedDraft' | 'saved' | 'deleted'; to?: string }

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

/** Stands at the bottom of the screen for a while, because the deleted line may be far down in the list. */
export function DeletedNote({ onDone }: { onDone: () => void }) {
  const a = useAdminText()
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    // The button that was pressed is gone, so the keyboard continues from here.
    ref.current?.focus({ preventScroll: true })
    const timer = setTimeout(onDone, 5000)
    return () => clearTimeout(timer)
  }, [])
  return (
    <p ref={ref} role="status" tabIndex={-1} className="fixed inset-x-4 bottom-5 z-40 mx-auto w-fit rounded-[6px] border-l-4 border-[#3c9a62] bg-ink px-6 py-3.5 font-semibold text-page shadow-lg outline-none">
      {a.deleted}
    </p>
  )
}

/** On or off, like a light switch. The eye shows how it is now: open when visitors see it, crossed out when they do not. */
export function ShowSwitch({ status, name, busy, onPress }: { status: Status; name: string; busy: boolean; onPress: () => void }) {
  const a = useAdminText()
  const on = status === 'published'
  const Sign = on ? Eye : EyeOff
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={`${a.status.published}: ${name}`} disabled={busy} onClick={onPress} className="group flex min-h-16 w-[4.5rem] shrink-0 flex-col items-center justify-center gap-1.5 rounded-ui px-1 text-center text-xs font-semibold leading-tight text-ink-soft disabled:opacity-40 sm:w-28 sm:text-sm">
      <span aria-hidden="true" className={`flex h-8 w-14 items-center rounded-full p-1 transition-colors ${on ? 'bg-[#2f7f50]' : 'bg-ink/30'}`}>
        <span className={`grid h-6 w-6 place-items-center rounded-full bg-white text-night transition-transform ${on ? 'translate-x-6' : ''}`}>
          <Sign size={15} />
        </span>
      </span>
      {a.status[status]}
    </button>
  )
}

export function DeleteSign({ label, name, busy, onPress }: { label: string; name: string; busy: boolean; onPress: () => void }) {
  return (
    <button type="button" aria-label={`${label}: ${name}`} title={label} disabled={busy} onClick={onPress} className="grid h-11 w-11 shrink-0 place-items-center rounded-ui text-ink-muted transition-colors hover:text-accent disabled:opacity-40">
      <Trash2 size={19} />
    </button>
  )
}

/** Shows only what has a text in one language. Not there when nothing is missing. */
export function HalfFilter({ count }: { count: number }) {
  const a = useAdminText()
  const [params, setParams] = useSearchParams()
  const on = params.get('show') === 'half'
  if (!count && !on) return null
  return (
    <button type="button" aria-pressed={on} onClick={() => setParams((now) => {
      if (on) now.delete('show')
      else now.set('show', 'half')
      return now
    }, { replace: true })} className={`mt-3 inline-flex min-h-11 items-center gap-2 rounded-ui border px-4 text-sm font-semibold transition-colors ${on ? 'border-ink bg-ink text-page' : 'border-ink/20 bg-card text-ink-soft hover:text-accent'}`}>
      {a.half} <span className="tabular-nums opacity-70">{count}</span>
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
