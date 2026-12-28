import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, ChevronsUp, Eye, EyeOff, ImageOff, ListOrdered, Plus, Search, Star } from 'lucide-react'
import { Price } from '../components/Price'
import { getRooms } from '../data/api'
import type { Product } from '../data/types'
import { useApi } from '../hooks/useApi'
import { useLanguage } from '../i18n'
import { matchesQuery } from '../lib/search'
import { getPieces, saveOrder, setStatus, troubleOf, type Trouble } from './api'
import { StatusMark, useAdminText, Wrong } from './parts'
import type { PieceLine, Status } from './types'
import { useLoad } from './useLoad'

/** What the form tells the list after saving. */
export type Saved = { note: 'savedPublished' | 'savedDraft' | 'deleted'; slug?: string }

const SHOWS = ['published', 'draft'] as const

export function PieceList() {
  const a = useAdminText()
  const { pick } = useLanguage()
  const { data: rooms } = useApi(getRooms)
  const { data: pieces, setData: setPieces, problem } = useLoad(getPieces)
  const [params, setParams] = useSearchParams()
  const state = useLocation().state as Saved | null
  /** The note about the last saving is old news after the next change. */
  const [noted, setNoted] = useState(false)
  const saved = noted ? null : state
  const [query, setQuery] = useState('')
  const [trouble, setTrouble] = useState<{ id: number; what: Trouble } | null>(null)
  const [busy, setBusy] = useState(0)
  /** The new order while it is being changed. */
  const [moving, setMoving] = useState<PieceLine[] | null>(null)

  if (problem) return problem
  const show = SHOWS.find((entry) => entry === params.get('show'))
  const room = params.get('room') ?? ''
  const filter = (name: string, value: string) =>
    setParams((now) => {
      if (value) now.set(name, value)
      else now.delete(name)
      return now
    }, { replace: true })
  const count = (status?: Status) => (pieces ?? []).filter((piece) => !status || piece.status === status).length
  const shown = moving ?? pieces?.filter((piece) => (!show || piece.status === show) && (!room || piece.room === room) && (!query.trim() || matchesQuery([piece.name], query)))

  const toggle = async (piece: PieceLine) => {
    const status: Status = piece.status === 'published' ? 'draft' : 'published'
    setBusy(piece.id)
    setNoted(true)
    setTrouble(null)
    try {
      await setStatus(piece.id, status)
      setPieces((all) => all?.map((entry) => (entry.id === piece.id ? { ...entry, status } : entry)))
    } catch (error) {
      setTrouble({ id: piece.id, what: troubleOf(error) })
    }
    setBusy(0)
  }
  const move = (from: number, to: number) =>
    setMoving((all) => {
      if (!all || to < 0 || to >= all.length) return all
      const next = [...all]
      next.splice(to, 0, ...next.splice(from, 1))
      return next
    })
  const keepOrder = async () => {
    if (!moving) return
    setBusy(-1)
    setTrouble(null)
    try {
      await saveOrder(moving.map(({ id }) => id))
      setPieces(moving)
      setMoving(null)
    } catch (error) {
      setTrouble({ id: -1, what: troubleOf(error) })
    }
    setBusy(0)
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="h-display text-2xl sm:text-4xl">{moving ? a.order : a.nav.furniture}</h1>
        {!moving && (
          <Link to="/admin/furniture/new" className="btn btn-primary max-sm:w-full">
            <Plus size={20} /> {a.add}
          </Link>
        )}
      </div>
      {saved && !moving && (
        <p role="status" className="mt-5 flex flex-wrap items-center gap-x-4 rounded-[6px] border-l-4 border-[#3c9a62] bg-card px-4 py-1.5 font-semibold">
          <span className="py-2">{a[saved.note]}</span>
          {saved.slug && saved.note === 'savedPublished' && (
            <a href={`/showroom/${saved.slug}`} target="_blank" rel="noreferrer" className="py-2 text-accent underline underline-offset-4">
              {a.see}
            </a>
          )}
        </p>
      )}

      {moving ? (
        <p className="lead mt-2">{a.orderLead}</p>
      ) : (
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
              <button key={entry ?? 'all'} type="button" aria-pressed={show === entry} onClick={() => filter('show', entry ?? '')} className={`min-h-10 rounded-[1px] px-3 text-sm font-semibold leading-tight transition-colors ${show === entry ? 'bg-ink text-page' : 'text-ink-soft hover:text-accent'}`}>
                {entry ? a.status[entry] : a.all} <span className="tabular-nums opacity-70">{count(entry)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {!shown ? (
        <div className="mt-5 grid gap-2.5" aria-hidden="true">
          {[0, 1, 2, 3].map((line) => (
            <div key={line} className="skeleton h-24 rounded-[6px]" />
          ))}
        </div>
      ) : shown.length ? (
        <ul className="mt-5 grid gap-2.5">
          {shown.map((piece, index) => {
            const name = pick(piece.name)
            const photo = (
              <span className="media-frame grid h-16 w-20 shrink-0 place-items-center text-ink-muted sm:h-20 sm:w-28">
                {piece.cover ? <img src={piece.cover.srcSm ?? piece.cover.src} alt="" loading="lazy" /> : <ImageOff size={22} />}
              </span>
            )
            const words = (
              <span className="min-w-0 flex-1 py-1">
                <span className="line-clamp-2 font-bold leading-snug sm:text-lg">{name}</span>
                <span className="mt-0.5 flex flex-wrap items-baseline gap-x-3 text-[15px] text-ink-muted">
                  {pick(rooms?.find((entry) => entry.slug === piece.room)?.name)}
                  <Price product={{ priceBirr: piece.priceBirr ?? undefined, offer: piece.offerPercent ? { percent: piece.offerPercent } : undefined } as Product} className="!font-medium" />
                </span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <StatusMark status={piece.status} />
                  {piece.featured && (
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
                  {moving ? (
                    <>
                      <span className="flex min-w-0 flex-1 items-center gap-3 p-2.5 sm:gap-5">
                        <span className="w-6 shrink-0 text-center font-bold tabular-nums text-ink-muted">{index + 1}</span>
                        {photo}
                        <span className="line-clamp-2 min-w-0 font-bold leading-snug">{name}</span>
                      </span>
                      <button type="button" disabled={!index} onClick={() => move(index, 0)} aria-label={`${a.top}: ${name}`} title={a.top} className="btn-icon hover:bg-mist hover:text-accent disabled:opacity-25 max-[400px]:hidden">
                        <ChevronsUp size={20} />
                      </button>
                      <button type="button" disabled={!index} onClick={() => move(index, index - 1)} aria-label={`${a.up}: ${name}`} title={a.up} className="btn-icon hover:bg-mist hover:text-accent disabled:opacity-25">
                        <ArrowUp size={20} />
                      </button>
                      <button type="button" disabled={index === shown.length - 1} onClick={() => move(index, index + 1)} aria-label={`${a.down}: ${name}`} title={a.down} className="btn-icon hover:bg-mist hover:text-accent disabled:opacity-25">
                        <ArrowDown size={20} />
                      </button>
                    </>
                  ) : (
                    <>
                      <Link to={`/admin/furniture/${piece.id}`} className="group flex min-w-0 flex-1 items-center gap-3 p-2.5 transition-colors hover:text-accent sm:gap-5">
                        {photo}
                        {words}
                      </Link>
                      <button type="button" disabled={busy === piece.id} onClick={() => void toggle(piece)} aria-label={`${piece.status === 'published' ? a.hide : a.publish}: ${name}`} className="flex min-h-14 min-w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-ui px-2 text-xs font-semibold text-ink-soft transition-colors hover:bg-mist hover:text-accent disabled:opacity-40">
                        {piece.status === 'published' ? <EyeOff size={20} /> : <Eye size={20} />}
                        {piece.status === 'published' ? a.hide : a.publish}
                      </button>
                    </>
                  )}
                </div>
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

      {moving ? (
        <div className="save-bar">
          <Wrong>{trouble?.id === -1 && a.trouble[trouble.what]}</Wrong>
          <button type="button" onClick={() => setMoving(null)} className="btn btn-outline">
            {a.cancel}
          </button>
          <button type="button" disabled={busy === -1} onClick={() => void keepOrder()} className="btn btn-primary">
            {busy === -1 ? a.saving : a.done}
          </button>
        </div>
      ) : (
        (pieces?.length ?? 0) > 1 && (
          <p className="mt-6 text-center">
            <button type="button" onClick={() => {
              setMoving(pieces!)
              window.scrollTo({ top: 0, behavior: 'instant' })
            }} className="btn btn-outline">
              <ListOrdered size={18} /> {a.order}
            </button>
          </p>
        )
      )}
    </div>
  )
}
