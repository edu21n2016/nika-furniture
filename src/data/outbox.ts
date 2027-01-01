// Orders wait here, on the visitor's own phone, until they reach the shop. Used by the pages and by src/sw.ts,
// so nothing in this file may touch the page itself.
import type { Inquiry } from './types'

type Order = Inquiry & {
  client_id: string
  /** When the customer pressed send. */
  written_at: string
}
/** `refused`: the shop's server does not want it. It stays here until the customer has seen that. */
type Kept = Order & { refused?: boolean }
/** What happened to an order that waited. */
export type OrderNews = 'sent' | 'refused'

const CHANNEL = 'anika-orders'
const LOCK = 'anika-orders'
export const SYNC_TAG = 'anika-orders'

/** Runs one action on the small database in the browser. */
function store<T>(mode: IDBTransactionMode, action: (orders: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open('anika', 1)
    opening.onupgradeneeded = () => opening.result.createObjectStore('orders', { keyPath: 'client_id' })
    opening.onerror = () => reject(opening.error)
    opening.onsuccess = () => {
      const db = opening.result
      const work = db.transaction('orders', mode)
      const request = action(work.objectStore('orders'))
      work.oncomplete = () => {
        db.close()
        resolve(request.result)
      }
      work.onabort = work.onerror = () => {
        db.close()
        reject(work.error)
      }
    }
  })
}
const keep = (order: Kept) => store('readwrite', (orders) => orders.put(order))
const drop = (id: string) => store('readwrite', (orders) => orders.delete(id))

const all = (): Promise<Kept[]> => store('readonly', (orders) => orders.getAll()).catch(() => [])

export const waitingOrders = async () => (await all()).filter((order) => !order.refused)
export const refusedOrders = async () => (await all()).filter((order) => order.refused)

/** The visitor changed their mind. */
export const forgetOrders = () => store('readwrite', (orders) => orders.clear()).catch(() => undefined)

/** The visitor has seen that these could not be sent. */
export async function forgetRefused() {
  for (const { client_id } of await refusedOrders()) await drop(client_id).catch(() => undefined)
}

/** `offline`: it never got an answer. `busy`: something is wrong now, but it may work later. `refused`: sending it again will not help. */
async function post(order: Order, check = ''): Promise<'sent' | 'offline' | 'busy' | 'refused'> {
  const form = new FormData()
  for (const [field, value] of Object.entries(order)) if (value) form.append(field, value)
  if (check) form.append('check', check)
  // On a slow line a photo takes a while, but nobody should wait for ever. (AbortSignal.timeout is missing on older phones.)
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), 60_000)
  try {
    const { ok, status } = await fetch('/api/inquiries', { method: 'POST', body: form, signal: stop.signal })
    // Only these two answers are about the order itself. Any other can come from something in between.
    return ok ? 'sent' : status === 400 || status === 413 ? 'refused' : 'busy'
  } catch {
    return 'offline'
  } finally {
    clearTimeout(timer)
  }
}

/** Only one tab, or the helper in the background, sends at a time. Older browsers have no locks; the server then still keeps an order only once. */
const alone = <T>(work: () => Promise<T>): Promise<T> => (navigator.locks ? (navigator.locks.request(LOCK, work) as Promise<T>) : work())

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')

/** The order that failed last. Pressing send again must not make a second one, because the server may have it already. */
let failed: { inquiry: Inquiry; id: string } | null = null
const isSame = (one: Inquiry, other: Inquiry) => [...new Set([...Object.keys(one), ...Object.keys(other)])].every((key) => one[key as keyof Inquiry] === other[key as keyof Inquiry])

/**
 * Sends an order. It is kept on the phone first, so it is safe when the line breaks or the page is closed;
 * `onKept` is called at that moment. `check` gives the answer of the robot check; an order that waits goes out without one. `waiting`: it goes out by itself later. `failed`: it could not be sent or kept.
 */
export async function sendOrder(inquiry: Inquiry, onKept?: () => void, check?: () => Promise<string>): Promise<'sent' | 'waiting' | 'failed'> {
  const order: Order = { ...inquiry, client_id: failed && isSame(failed.inquiry, inquiry) ? failed.id : newId(), written_at: new Date().toISOString() }
  const kept = await keep(order).then(() => true, () => false)
  if (kept) onKept?.()
  return alone(async () => {
    // While this waited for its turn, the order may already have gone out with the older ones.
    if (kept) {
      const now = (await all()).find((entry) => entry.client_id === order.client_id)
      if (!now) return 'sent'
    }
    const result = navigator.onLine === false && kept ? 'offline' : await post(order, await check?.())
    if (result === 'offline' && kept) return 'waiting'
    if (kept) await drop(order.client_id)
    failed = result === 'sent' ? null : { inquiry, id: order.client_id }
    return result === 'sent' ? 'sent' : 'failed'
  })
}

/** Tries the waiting orders again. Gives how many are still waiting. */
export async function sendWaiting(): Promise<number> {
  if (!(await waitingOrders()).length) return 0
  return alone(async () => {
    const orders = await waitingOrders()
    let left = orders.length
    for (const order of orders) {
      const result = await post(order)
      // If one does not get through, the next would not either, and photos cost the visitor's mobile data.
      if (result === 'offline' || result === 'busy') break
      if (result === 'sent') await drop(order.client_id)
      else await keep({ ...order, refused: true })
      left -= 1
      announce(result)
    }
    return left
  })
}

/** Listeners in this tab, for older browsers that cannot talk between tabs. */
const listeners = new Set<(news: OrderNews) => void>()

function announce(news: OrderNews) {
  if (typeof BroadcastChannel === 'undefined') return listeners.forEach((tell) => tell(news))
  const channel = new BroadcastChannel(CHANNEL)
  channel.postMessage(news)
  channel.close()
}

/** Calls back in every open tab when a waiting order was sent or refused. */
export function onOrderNews(tell: (news: OrderNews) => void) {
  if (typeof BroadcastChannel === 'undefined') {
    listeners.add(tell)
    return () => void listeners.delete(tell)
  }
  const channel = new BroadcastChannel(CHANNEL)
  channel.onmessage = (event: MessageEvent<OrderNews>) => tell(event.data)
  return () => channel.close()
}
