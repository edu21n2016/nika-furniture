import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ImageOff, Plus, Search, Shapes, Star } from 'lucide-react'
import { Price } from '../components/Price'
import type { Product } from '../data/types'
import { useShown } from '../hooks/useShown'
import { useLanguage } from '../i18n'
import { matchesQuery } from '../lib/search'
import { deletePiece, getPieces, getRoomLines, saveOrder, setStatus, troubleOf, type Trouble } from './api'
import { DeletedNote, DeleteSign, HalfFilter, MoreButton, OrderButton, SavedNote, ShowSwitch, Thumb, Waiting } from './listParts'
import { OrderList } from './OrderList'
import { DeleteSure, useAdminText, Wrong } from './parts'
import type { PieceLine, Status } from './types'
import { useLoad } from './useLoad'

const SHOWS = ['published', 'draft'] as const

export function PieceList() {
  const a = useAdminText()
  const { pick } = useLanguage()
  const { data: rooms } = useLoad(getRoomLines)
  const { data: pieces, setData: setPieces, problem } = useLoad(getPieces)
  const [params, setParams] = useSearchParams()
  /** The note about the last saving is old news after the next change. */
  const [noted, setNoted] = useState(false)
  const [query, setQuery] = useState('')
  const [trouble, setTrouble] = useState<{ id: number; what: Trouble } | null>(null)
  const [busy, setBusy] = useState(0)
  const [ordering, setOrdering] = useState(false)

  const show = SHOWS.find((entry) => entry === params.get('show'))
  const half = params.get('show') === 'half'
  const room = params.get('room') ?? ''
  const filter = (name: string, value: string) =>
    setParams((now) => {
      if (value) now.set(name, value)
      else now.delete(name)
      return now
    }, { replace: true })
  const count = (status?: Status) => (pieces ?? []).filter((piece) => !status || piece.status === status).length
  const shown = pieces?.filter((piece) => (!show || piece.status === show) && (!half || piece.halfTranslated) && (!room || piece.room === room) && (!query.trim() || matchesQuery([piece.name], query)))
  const { limit, showMore, more } = useShown(shown?.length ?? 0, 20)
  /** Waits for a second yes. */
  const [sure, setSure] = useState<number | null>(null)
  const [deleted, setDeleted] = useState(false)
  if (problem) return problem

  const toggle = async (piece: PieceLine) => {
    const status: Status = piece.status === 'published' ? 'draft' : 'published'
    setBusy(piece.id)
    setNoted(true)
    setDeleted(false)
    setTrouble(null)
    try {
      await setStatus(piece.id, status)
      setPieces((all) => all?.map((entry) => (entry.id === piece.id ? { ...entry, status } : entry)))
      // Another piece may have come to the home page or left it. The lines stay where they are, so nothing jumps away under a finger.
      const now = await getPieces().catch(() => [])
      setPieces((all) => all?.map((entry) => now.find(({ id }) => id === entry.id) ?? entry))
    } catch (error) {
      setTrouble({ id: piece.id, what: troubleOf(error) })
    }
    setBusy(0)
  }
  const remove = async ({ id }: PieceLine) => {
    setBusy(id)
    setNoted(true)
    setDeleted(false)
    setTrouble(null)
    try {
      await deletePiece(id)
      setPieces((all) => all?.filter((entry) => entry.id !== id))
      setDeleted(true)
      // Another piece may take its place on the home page.
      const now = await getPieces().catch(() => null)
      if (now) setPieces(now)
    } catch (error) {
      // Somebody else was faster.
      if (troubleOf(error) === 'gone') {
        setPieces((all) => all?.filter((entry) => entry.id !== id))
        setDeleted(true)
      } else setTrouble({ id, what: troubleOf(error) })
    }
    setSure(null)
    setBusy(0)
  }
  /** With the newest list, or saving the order would undo what changed meanwhile. */
  const startOrdering = async () => {
    const now = await getPieces().catch(() => null)
    if (now) setPieces(now)
    setOrdering(true)
  }
  const picture = ({ cover }: PieceLine) => <Thumb>{cover ? <img src={cover.srcSm ?? cover.src} alt="" loading="lazy" /> : <ImageOff size={22} />}</Thumb>
  if (ordering && pieces) {
    return (
      <OrderList
        start={pieces.map((piece) => ({ id: piece.id, name: pick(piece.name), picture: picture(piece), piece }))}
        lead={a.orderLead}
        onClose={() => setOrdering(false)}
        onSave={async (items) => {
          await saveOrder(items.map(({ piece }) => piece.id))
          setPieces(items.map(({ piece }) => piece))
        }}
      />
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="h-display text-2xl sm:text-4xl">{a.nav.furniture}</h1>
        <div className="flex flex-wrap gap-3 max-sm:w-full max-sm:flex-col-reverse">
          <Link to="/admin/furniture/categories" className="btn btn-outline">
            <Shapes size={19} /> {a.categories}
          </Link>
          <Link to="/admin/furniture/new" className="btn btn-primary">
            <Plus size={20} /> {a.add}
          </Link>
        </div>
      </div>
      {!noted && <SavedNote />}
      {deleted && <DeletedNote onDone={() => setDeleted(false)} />}

        <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto_auto]">
          <label className="relative block">
            <Search size={18} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={a.search} aria-label={a.search} className="field !pl-11" />
          </label>
          <select value={room} onChange={(event) => filter('room', event.target.value)} aria-label={a.room} className="field lg:w-56">
            <option value="">{a.allRooms}</option>
            {rooms?.map((entry) => (
              <option key={entry.slug} value={entry.slug}>
                {pick(entry.name)}
              </option>
            ))}
          </select>
          <div role="group" aria-label={a.nav.furniture} className="grid grid-cols-3 rounded-ui border border-ink/20 bg-card p-1 lg:flex">
            {([undefined, ...SHOWS] as const).map((entry) => (
              <button key={entry ?? 'all'} type="button" aria-pressed={!half && show === entry} onClick={() => filter('show', entry ?? '')} className={`min-h-10 rounded-[1px] px-3 text-sm font-semibold leading-tight transition-colors ${!half && show === entry ? 'bg-ink text-page' : 'text-ink-soft hover:text-accent'}`}>
                {entry ? a.status[entry] : a.all} <span className="tabular-nums opacity-70">{count(entry)}</span>
              </button>
            ))}
          </div>
        </div>
      <HalfFilter count={(pieces ?? []).filter((piece) => piece.halfTranslated).length} />

      {!shown ? (
        <Waiting />
      ) : shown.length ? (
        <ul className="mt-5 grid gap-2.5">
          {shown.slice(0, limit).map((piece) => {
            const name = pick(piece.name)
            const words = (
              <span className="min-w-0 flex-1 py-1">
                <span className="line-clamp-2 font-bold leading-snug sm:text-lg">{name}</span>
                <span className="mt-0.5 flex flex-wrap items-baseline gap-x-3 text-[15px] text-ink-muted">
                  {pick(rooms?.find((entry) => entry.slug === piece.room)?.name)}
                  <Price product={{ priceBirr: piece.priceBirr ?? undefined, priceFrom: piece.priceFrom, offer: piece.offerPercent ? { percent: piece.offerPercent } : undefined } as Product} className="!font-medium" />
                </span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                  {piece.onHome && (
                    <span className="inline-flex items-center gap-1 text-sm text-ink-muted">
                      <Star size={14} aria-hidden="true" /> {a.featured}
                    </span>
                  )}
                  {piece.halfTranslated && <span className="text-sm font-medium text-accent">{a.half}</span>}
                </span>
              </span>
            )
            return (
              <li key={piece.id} className="rounded-[6px] border border-ink/10 bg-card">
                <div className="flex items-center gap-1 pr-1.5 sm:pr-3">
                      <Link to={`/admin/furniture/${piece.id}`} className="group flex min-w-0 flex-1 items-center gap-3 p-2.5 transition-colors hover:text-accent sm:gap-5">
                        {picture(piece)}
                        {words}
                      </Link>
                      <ShowSwitch status={piece.status} name={name} busy={busy === piece.id} onPress={() => void toggle(piece)} />
                      <DeleteSign label={a.delete} name={name} busy={busy === piece.id} onPress={() => setSure(piece.id)} />
                </div>
                {sure === piece.id && (
                  <div className="border-t border-ink/10 px-4 py-3">
                    <DeleteSure question={a.deleteSure} busy={busy === piece.id} onDelete={() => void remove(piece)} onCancel={() => setSure(null)} />
                  </div>
                )}
                {trouble?.id === piece.id && (
                  <div className="px-4 pb-3">
                    <Wrong>{a.trouble[trouble.what]}</Wrong>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="lead mt-5 rounded-[6px] border border-dashed border-ink/20 px-6 py-14 text-center">{pieces?.length ? a.nothing : a.empty}</p>
      )}

      {more && <MoreButton onPress={showMore} />}
      {(pieces?.length ?? 0) > 1 && <OrderButton onPress={() => void startOrdering()} />}
    </div>
  )
}
