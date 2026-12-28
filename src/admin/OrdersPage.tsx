import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ExternalLink, Phone } from 'lucide-react'
import { TelegramIcon, WhatsAppIcon } from '../components/Icons'
import { useLanguage } from '../i18n'
import { dialNumber } from '../lib/phone'
import { changeOrder, deleteOrder, getOrders, orderPhoto, troubleOf, type Trouble } from './api'
import { DeleteButton } from './formParts'
import { MoreButton, Waiting } from './listParts'
import { LogInAgain } from './LogInAgain'
import { useAdminText, Wrong } from './parts'
import type { Order, OrderPage, OrderStatus } from './types'

const STATUSES: OrderStatus[] = ['new', 'contacted', 'closed']

function OrderCard({ order, onChange, onDelete }: { order: Order; onChange: (change: Partial<Order>) => void; onDelete: () => void }) {
  const a = useAdminText()
  const { lang, pick } = useLanguage()
  const [note, setNote] = useState(order.note)
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const attempt = async (work: () => Promise<unknown>, then: () => void) => {
    setBusy(true)
    setTrouble(null)
    try {
      await work()
      then()
    } catch (error) {
      setTrouble(troubleOf(error))
    }
    setBusy(false)
  }
  const change = (part: { status?: OrderStatus; note?: string }) => attempt(() => changeOrder(order.id, part), () => onChange(part))
  const number = dialNumber(order.phone)
  const when = new Intl.DateTimeFormat(lang === 'am' ? 'am-ET-u-ca-gregory' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Addis_Ababa' }).format(new Date(order.writtenAt))
  const facts: [string, string][] = [
    [a.room, order.room ? pick(order.room) : ''],
    [a.dimensions, order.size],
  ]
  return (
    <li className={`rounded-[6px] border bg-card p-4 sm:p-6 ${order.status === 'new' ? 'border-brand/60' : 'border-ink/10'}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="h-title min-w-0 break-words text-xl">{order.name}</h2>
        <p className="text-[15px] text-ink-muted">{when}</p>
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
              <button key={status} type="button" aria-pressed={order.status === status} onClick={() => order.status !== status && void change({ status })} className={`min-h-10 rounded-[1px] px-3 text-sm font-semibold leading-tight transition-colors ${order.status === status ? 'bg-ink text-page' : 'text-ink-soft hover:text-accent'}`}>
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
            <textarea id={`note-${order.id}`} rows={note.length > 60 ? 3 : 1} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder={a.noteHint} className="field min-h-12 flex-1 resize-y" />
            {note.trim() !== order.note && (
              <button type="button" disabled={busy} onClick={() => void change({ note: note.trim() })} className="btn btn-primary btn-sm min-h-12">
                {a.save}
              </button>
            )}
          </div>
        </div>
      </div>
      <Wrong>{trouble && a.trouble[trouble]}</Wrong>
      <div className="-mb-3 mt-2">
        <DeleteButton label={a.deleteOrder} question={a.deleteOrderSure} busy={busy} onDelete={() => void attempt(() => deleteOrder(order.id), onDelete)} />
      </div>
    </li>
  )
}

/** Everything that customers sent from the Contact page, the newest first. */
export function OrdersPage() {
  const a = useAdminText()
  const [params, setParams] = useSearchParams()
  const show = STATUSES.find((status) => status === params.get('show'))
  const [data, setData] = useState<OrderPage | null>(null)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(
    (before?: number) => {
      let active = true
      setTrouble(null)
      setBusy(true)
      getOrders(show, before)
        .then(
          (page) => active && setData((now) => (before && now ? { ...page, orders: [...now.orders, ...page.orders] } : page)),
          (error) => active && setTrouble(troubleOf(error)),
        )
        .finally(() => active && setBusy(false))
      return () => {
        active = false
      }
    },
    [show],
  )
  useEffect(() => {
    setData(null)
    return load()
  }, [load])

  const all = data && data.counts.new + data.counts.contacted + data.counts.closed
  /** The card stays where it is after a change, so a wrong tap can be put right. Only the numbers move. */
  const change = (order: Order, part: Partial<Order>) =>
    setData((now) => {
      if (!now) return now
      const counts = { ...now.counts }
      if (part.status) {
        counts[order.status] -= 1
        counts[part.status] += 1
      }
      return { ...now, counts, orders: now.orders.map((entry) => (entry.id === order.id ? { ...entry, ...part } : entry)) }
    })

  if (trouble === 'out') return <LogInAgain />
  return (
    <div>
      <h1 className="h-display text-2xl sm:text-4xl">{a.nav.orders}</h1>
      <div role="group" aria-label={a.nav.orders} className="mt-5 grid grid-cols-4 rounded-ui border border-ink/20 bg-card p-1 lg:w-fit lg:grid-cols-[repeat(4,auto)]">
        {([undefined, ...STATUSES] as const).map((status) => (
          <button key={status ?? 'all'} type="button" aria-pressed={show === status} onClick={() => setParams(status ? { show: status } : {}, { replace: true })} className={`min-h-11 rounded-[1px] px-1.5 text-sm font-semibold leading-tight transition-colors sm:px-5 ${show === status ? 'bg-ink text-page' : 'text-ink-soft hover:text-accent'}`}>
            {status ? a.orderStatus[status] : a.all} <span className="tabular-nums opacity-70">{data ? (status ? data.counts[status] : all) : ''}</span>
          </button>
        ))}
      </div>
      {trouble ? (
        <div className="mt-5">
          <Wrong>{a.trouble[trouble]}</Wrong>
          <button type="button" onClick={() => load(data?.orders.at(-1)?.id)} className="btn btn-outline mt-4">
            {a.again}
          </button>
        </div>
      ) : !data ? (
        <Waiting />
      ) : data.orders.length ? (
        <ul className="mt-5 grid gap-4">
          {data.orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onChange={(part) => change(order, part)}
              onDelete={() => setData((now) => now && { ...now, counts: { ...now.counts, [order.status]: now.counts[order.status] - 1 }, orders: now.orders.filter(({ id }) => id !== order.id) })}
            />
          ))}
        </ul>
      ) : (
        <p className="lead mt-5 rounded-[6px] border border-dashed border-ink/20 px-6 py-14 text-center">{all ? a.nothing : a.noOrders}</p>
      )}
      {data?.more && !busy && !trouble && <MoreButton onPress={() => load(data.orders.at(-1)?.id)} />}
    </div>
  )
}
