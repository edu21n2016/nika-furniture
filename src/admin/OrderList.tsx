import { useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronsUp } from 'lucide-react'
import { troubleOf, type Trouble } from './api'
import { useAdminText, Wrong } from './parts'

type Item = { id: number | string; name: string; picture: ReactNode }

/** Changes which piece or video comes first. Buttons instead of dragging, because they also work well on a phone. */
export function OrderList<Entry extends Item>({ start, lead, onSave, onClose }: { start: Entry[]; lead: string; onSave: (items: Entry[]) => Promise<void>; onClose: () => void }) {
  const a = useAdminText()
  const [items, setItems] = useState(start)
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const move = (from: number, to: number) =>
    setItems((all) => {
      const next = [...all]
      next.splice(to, 0, ...next.splice(from, 1))
      return next
    })
  const save = async () => {
    setBusy(true)
    setTrouble(null)
    try {
      await onSave(items)
      onClose()
    } catch (error) {
      setTrouble(troubleOf(error))
      setBusy(false)
    }
  }
  const tool = 'btn-icon hover:bg-mist hover:text-accent disabled:opacity-25'
  return (
    <div>
      <h1 className="h-display text-2xl sm:text-4xl">{a.order}</h1>
      <p className="lead mt-2">{lead}</p>
      <ul className="mt-5 grid gap-2.5">
        {items.map(({ id, name, picture }, index) => (
          <li key={id} className="flex items-center gap-1 rounded-[6px] border border-ink/10 bg-card pr-1.5 sm:pr-3">
            <span className="flex min-w-0 flex-1 items-center gap-3 p-2.5 sm:gap-5">
              <span className="w-6 shrink-0 text-center font-bold tabular-nums text-ink-muted">{index + 1}</span>
              {picture}
              <span className="line-clamp-2 min-w-0 font-bold leading-snug">{name}</span>
            </span>
            <button type="button" disabled={!index} onClick={() => move(index, 0)} aria-label={`${a.top}: ${name}`} title={a.top} className={`${tool} max-[400px]:hidden`}>
              <ChevronsUp size={20} />
            </button>
            <button type="button" disabled={!index} onClick={() => move(index, index - 1)} aria-label={`${a.up}: ${name}`} title={a.up} className={tool}>
              <ArrowUp size={20} />
            </button>
            <button type="button" disabled={index === items.length - 1} onClick={() => move(index, index + 1)} aria-label={`${a.down}: ${name}`} title={a.down} className={tool}>
              <ArrowDown size={20} />
            </button>
          </li>
        ))}
      </ul>
      <div className="save-bar">
        <Wrong>{trouble && a.trouble[trouble]}</Wrong>
        <button type="button" onClick={onClose} className="btn btn-outline">
          {a.cancel}
        </button>
        <button type="button" disabled={busy} onClick={() => void save()} className="btn btn-primary">
          {busy ? a.saving : a.done}
        </button>
      </div>
    </div>
  )
}
