import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { ExternalLink, Phone, Search, ShieldAlert } from 'lucide-react'
import { TelegramIcon, WhatsAppIcon } from '../components/Icons'
import { useLanguage } from '../i18n'
import { timeInWords } from '../lib/openHours'
import { dialNumber } from '../lib/phone'
import { changeOrder, deleteOrder, getOrder, getOrders, orderPhoto, troubleOf, type Trouble } from './api'
import { keepNote, readNote, type TypedNote } from './drafts'
import { DeleteButton } from './formParts'
import { MoreButton, Waiting } from './listParts'
import { LogInAgain } from './LogInAgain'
import { withNew } from './newOrders'
import { useNews } from './news'
import { useAdminText, Wrong } from './parts'
import type { Lang } from '../data/types'
import type { Order, OrderGroup, OrderPage, OrderStatus } from './types'

const STATUSES: OrderStatus[] = ['new', 'contacted', 'closed']
const GROUPS: OrderGroup[] = [...STATUSES, 'spam']
const groupOf = (order: Order): OrderGroup => (order.spam ? 'spam' : order.status)
/** Not a fault: the note waits for a second look. */
class NotSaved extends Error {}

/** The day and time in Addis Ababa. In Amharic with the Ethiopian clock, like the opening hours. */
export function whenWritten(writtenAt: string, lang: Lang) {
  const date = new Date(writtenAt)
  const day = new Intl.DateTimeFormat(lang === 'am' ? 'am-ET-u-ca-gregory' : 'en-GB', { dateStyle: 'medium', timeZone: 'Africa/Addis_Ababa' }).format(date)
  const time = ((date.getUTCHours() + 3) % 24) + date.getUTCMinutes() / 60
  return `${day}, ${timeInWords(time)[lang]}`
}

function OrderCard({ order, onChange, onDelete }: { order: Order; onChange: (change: Partial<Order>) => void; onDelete: () => void }) {
  const a = useAdminText()
  const { lang, pick } = useLanguage()
  const [typed, setTyped] = useState(() => readNote(order.id))
  const [bothNotes, setBothNotes] = useState(false)
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const attempt = async (work: () => Promise<unknown>, then: () => void) => {
    setBusy(true)
    setTrouble(null)
    try {
      await work()
      then()
    } catch (error) {
      if (!(error instanceof NotSaved)) setTrouble(troubleOf(error))
    }
    setBusy(false)
  }
  const note = typed?.text ?? order.note
  const type = (next: TypedNote | null) => {
    setTyped(next)
    keepNote(order.id, next)
  }
  const saveNote = async (text: string) => {
    const seen = typed?.seen ?? order.note
    setBothNotes(false)
    await attempt(
      async () => {
        try {
          await changeOrder(order.id, { note: text, seenNote: seen })
        } catch (error) {
          if (troubleOf(error) !== 'changed') throw error
          // Somebody else wrote a note too. Both are put together, and the person here decides.
          const now = await getOrder(order.id)
          onChange({ note: now.note, status: now.status })
          type({ text: !now.note || text.includes(now.note) ? text : now.note.includes(text) ? now.note : `${now.note}\n${text}`, seen: now.note })
          setBothNotes(true)
          throw new NotSaved()
        }
      },
      () => {
        onChange({ note: text })
        type(null)
      },
    )
  }
  const markSpam = (spam: boolean) => void attempt(() => changeOrder(order.id, { spam }), () => onChange({ spam }))
  const number = dialNumber(order.phone)
  const facts: [string, string][] = [
    [a.wants, order.item],
    [a.room, order.room ? pick(order.room) : ''],
    [a.dimensions, order.size],
  ]
  return (
    <li id={`order-${order.id}`} className={`scroll-mt-4 rounded-[6px] border bg-card p-4 sm:p-6 ${order.status === 'new' && !order.spam ? 'border-brand/60' : 'border-ink/10'}`}>
      {order.spam && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-ui bg-mist p-3 pl-4">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldAlert size={19} aria-hidden="true" className="shrink-0 text-accent" /> {a.spamNote}
          </p>
          <button type="button" disabled={busy} onClick={() => markSpam(false)} className="btn btn-outline btn-sm">
            {a.notSpam}
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="h-title min-w-0 break-words text-xl">{order.name}</h2>
        <p className="text-[15px] text-ink-muted">{whenWritten(order.writtenAt, lang)}</p>
      </div>
      <p className="mt-1 text-[15px] text-ink-muted">
        <span className="font-semibold tabular-nums text-ink">{order.phone}</span> · {a.speaks[order.lang]}
      </p>
      <div className={`mt-4 grid gap-5 ${order.hasPhoto ? 'sm:grid-cols-[minmax(0,1fr)_12rem]' : ''}`}>
        <div className="min-w-0">
          <dl className="grid gap-2">
            {order.piece && (
              <div className="flex flex-wrap gap-x-3">
                <dt className="text-ink-muted">{a.piece}</dt>
                <dd className="font-semibold">
                  {order.piece.slug ? (
                    <a href={`/showroom/${order.piece.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-accent underline underline-offset-4">
                      {pick(order.piece.name)} <ExternalLink size={15} aria-hidden="true" />
                    </a>
                  ) : (
                    pick(order.piece.name)
                  )}
                </dd>
              </div>
            )}
            {facts.map(
              ([label, value]) =>
                value && (
                  <div key={label} className="flex flex-wrap gap-x-3">
                    <dt className="text-ink-muted">{label}</dt>
                    <dd className="min-w-0 break-words font-semibold">{value}</dd>
                  </div>
                ),
            )}
          </dl>
          {order.message && <p className="mt-4 whitespace-pre-line break-words leading-relaxed">{order.message}</p>}
        </div>
        {order.hasPhoto && (
          <a href={orderPhoto(order.id)} target="_blank" rel="noreferrer" aria-label={a.customerPhoto} className="media-frame block aspect-[4/3] max-w-xs">
            <img src={orderPhoto(order.id)} alt={a.customerPhoto} loading="lazy" />
          </a>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-2.5">
        <a href={`tel:${number ?? order.phone.replace(/[^\d+]/g, '')}`} className="btn btn-primary btn-sm">
          <Phone size={17} /> {a.call}
        </a>
        {number && (
          <>
            <a href={`https://wa.me/${number.slice(1)}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
              <WhatsAppIcon /> WhatsApp
            </a>
            <a href={`https://t.me/${number}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
              <TelegramIcon /> Telegram
            </a>
          </>
        )}
      </div>

      <div className="mt-6 grid gap-5 border-t border-ink/10 pt-5 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-8">
        <fieldset disabled={busy}>
          <legend className="mb-2 font-semibold">{a.orderState}</legend>
          <div className="grid grid-cols-3 rounded-ui border border-ink/20 p-1 lg:flex">
            {STATUSES.map((status) => (
              <button key={status} type="button" aria-pressed={order.status === status} onClick={() => order.status !== status && void attempt(() => changeOrder(order.id, { status }), () => onChange({ status }))} className={`min-h-10 rounded-[1px] px-3 text-sm font-semibold leading-tight transition-colors ${order.status === status ? 'bg-ink text-page' : 'text-ink-soft hover:text-accent'}`}>
                {a.orderStatus[status]}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor={`note-${order.id}`} className="mb-2 block font-semibold">
            {a.note}
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
            <textarea id={`note-${order.id}`} rows={note.length > 60 || note.includes('\n') ? 3 : 1} maxLength={1000} value={note} readOnly={busy} onChange={(event) => type({ text: event.target.value, seen: typed?.seen ?? order.note })} placeholder={a.noteHint} className="field min-h-12 flex-1 resize-y" />
            {note.trim() !== order.note && (
              <button type="button" disabled={busy} onClick={() => void saveNote(note.trim())} className="btn btn-primary btn-sm min-h-12">
                {a.save}
              </button>
            )}
          </div>
          <Wrong>{bothNotes && a.bothNotes}</Wrong>
        </div>
      </div>
      <Wrong>{trouble && a.trouble[trouble]}</Wrong>
      <div className="-mb-3 mt-2 flex flex-wrap items-center justify-between gap-x-6">
        <DeleteButton label={a.deleteOrder} question={a.deleteOrderSure} busy={busy} onDelete={() => void attempt(() => deleteOrder(order.id), onDelete)} />
        {!order.spam && (
          <button type="button" disabled={busy} onClick={() => markSpam(true)} className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ink-muted hover:text-accent">
            <ShieldAlert size={17} aria-hidden="true" /> {a.isSpam}
          </button>
        )}
      </div>
    </li>
  )
}

/** Everything that customers sent from the Contact page, the newest first. New ones appear by themselves. */
export function OrdersPage() {
  const a = useAdminText()
  const { news, refresh } = useNews()
  const { hash } = useLocation()
  const [params, setParams] = useSearchParams()
  const show = GROUPS.find((group) => group === params.get('show'))
  const [typed, setTyped] = useState('')
  const [query, setQuery] = useState('')
  const [data, setData] = useState<OrderPage | null>(null)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const [busy, setBusy] = useState<'first' | 'more' | null>('first')
  const [arrived, setArrived] = useState(false)
  /** Counts the questions to the server: only the answer to the last one is shown. */
  const turn = useRef(0)
  const list = useRef(0)
  const open = useRef(data)
  open.current = data

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(typed.trim()), 400)
    return () => window.clearTimeout(timer)
  }, [typed])

  const load = useCallback(
    async (before?: number) => {
      const mine = ++turn.current
      setTrouble(null)
      setBusy(before ? 'more' : 'first')
      if (!before) {
        list.current += 1
        setArrived(false)
      }
      try {
        const page = await getOrders(show, query, before)
        if (mine !== turn.current) return
        setData((now) => (before && now ? { ...page, orders: [...now.orders, ...page.orders] } : page))
        setBusy(null)
      } catch (error) {
        if (mine !== turn.current) return
        setTrouble(troubleOf(error))
        // After a failed "show more" the list stays.
        setBusy(before ? null : 'first')
      }
    },
    [show, query],
  )
  useEffect(() => {
    void load()
    return () => {
      turn.current += 1
      list.current += 1
    }
  }, [load])

  /** Another group or a search may not show a new order, so there only the numbers move. */
  const quiet = Boolean(query) || (show !== undefined && show !== 'new')
  /** Puts the orders that came in meanwhile above the others. When that fails, the button stays to try again. */
  const addNew = useCallback(async () => {
    const mine = list.current
    const page = await getOrders(show, query).catch(() => null)
    if (mine !== list.current) return
    if (!page || !open.current) return setArrived(!quiet)
    const next = withNew(open.current, page)
    if (next === page) {
      // An older page that is still on its way does not belong to this list.
      turn.current += 1
      setBusy(null)
    }
    setArrived(false)
    setData(next)
    return undefined
  }, [show, query, quiet])
  const known = useRef<number | null>(null)
  useEffect(() => {
    if (!news) return
    const isNew = known.current !== null && news.latest > known.current
    known.current = Math.max(known.current ?? 0, news.latest)
    if (!isNew) return
    // Somebody who reads or types further down is not disturbed: there a button tells it.
    if (quiet || (window.scrollY < 200 && !(document.activeElement instanceof HTMLTextAreaElement))) void addNew()
    else setArrived(true)
  }, [news, addNew, quiet])

  // From the first page of the admin straight to one order.
  const target = data && hash ? hash.slice(1) : ''
  useEffect(() => {
    if (target) document.getElementById(target)?.scrollIntoView({ block: 'start' })
  }, [target])

  const all = data && data.counts.new + data.counts.contacted + data.counts.closed
  /** The card stays where it is after a change, so a wrong tap can be put right. Only the numbers move. */
  const change = (order: Order, part: Partial<Order>) => {
    setData((now) => {
      if (!now) return now
      const counts = { ...now.counts }
      counts[groupOf(order)] -= 1
      counts[groupOf({ ...order, ...part })] += 1
      return { ...now, counts, orders: now.orders.map((entry) => (entry.id === order.id ? { ...entry, ...part } : entry)) }
    })
    if (part.status || part.spam !== undefined) refresh()
  }

  if (trouble === 'out') return <LogInAgain />
  return (
    <div>
      <h1 className="h-display text-2xl sm:text-4xl">{a.nav.orders}</h1>
      <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <label className="relative block">
          <Search size={18} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input type="search" value={typed} maxLength={60} onChange={(event) => setTyped(event.target.value)} placeholder={a.searchOrders} aria-label={a.searchOrders} className="field !pl-11" />
        </label>
        <div role="group" aria-label={a.nav.orders} className="grid grid-cols-4 rounded-ui border border-ink/20 bg-card p-1 lg:grid-cols-[repeat(4,auto)]">
          {([undefined, ...STATUSES] as const).map((status) => (
            <button key={status ?? 'all'} type="button" aria-pressed={show === status} onClick={() => setParams(status ? { show: status } : {}, { replace: true })} className={`min-h-11 rounded-[1px] px-1.5 text-sm font-semibold leading-tight transition-colors sm:px-5 ${show === status ? 'bg-ink text-page' : 'text-ink-soft hover:text-accent'}`}>
              {status ? a.orderStatus[status] : a.all} <span className="tabular-nums opacity-70">{data ? (status ? data.counts[status] : all) : ''}</span>
            </button>
          ))}
        </div>
      </div>
      {/* Its own line, and only when there is something: most days nobody needs it. */}
      {data && (data.counts.spam > 0 || show === 'spam') && (
        <div className="mt-3">
          <button type="button" aria-pressed={show === 'spam'} onClick={() => setParams(show === 'spam' ? {} : { show: 'spam' }, { replace: true })} className={`inline-flex min-h-11 items-center gap-2 rounded-ui border px-4 text-sm font-semibold transition-colors ${show === 'spam' ? 'border-ink bg-ink text-page' : 'border-ink/20 bg-card text-ink-soft hover:text-accent'}`}>
            <ShieldAlert size={17} aria-hidden="true" /> {a.spam} <span className="tabular-nums opacity-70">{data.counts.spam}</span>
          </button>
          {show === 'spam' && <p className="mt-3 max-w-2xl leading-relaxed text-ink-muted">{a.spamLead}</p>}
        </div>
      )}
      {arrived && (
        <p role="status" className="sticky top-3 z-20 mt-5 text-center">
          <button
            type="button"
            onClick={() => {
              void addNew()
              window.scrollTo({ top: 0, behavior: 'instant' })
            }}
            className="btn btn-primary shadow-lg"
          >
            {a.newArrived}
          </button>
        </p>
      )}
      {busy === 'first' || !data ? (
        !trouble && <Waiting />
      ) : data.orders.length ? (
        <ul className="mt-5 grid gap-4">
          {data.orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onChange={(part) => change(order, part)}
              onDelete={() => {
                keepNote(order.id, null)
                setData((now) => now && { ...now, counts: { ...now.counts, [groupOf(order)]: now.counts[groupOf(order)] - 1 }, orders: now.orders.filter(({ id }) => id !== order.id) })
                refresh()
              }}
            />
          ))}
        </ul>
      ) : (
        <p className="lead mt-5 rounded-[6px] border border-dashed border-ink/20 px-6 py-14 text-center">{all ? a.nothing : a.noOrders}</p>
      )}
      {trouble && (
        <div className="mt-5">
          <Wrong>{a.trouble[trouble]}</Wrong>
          <button type="button" onClick={() => void load(busy === 'first' ? undefined : data?.orders.at(-1)?.id)} className="btn btn-outline mt-4">
            {a.again}
          </button>
        </div>
      )}
      {data?.more && !busy && !trouble && <MoreButton onPress={() => void load(data.orders.at(-1)?.id)} />}
    </div>
  )
}
