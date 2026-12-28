import type { OrderPage } from './types'

/** Puts the newest page above the list that is open. When so many came in that the two do not meet, the new page takes the list's place: a gap in between would never be filled. */
export function withNew(open: OrderPage, page: OrderPage): OrderPage {
  const known = new Set(open.orders.map(({ id }) => id))
  if (page.more && !page.orders.some(({ id }) => known.has(id))) return page
  return { ...open, counts: page.counts, orders: [...page.orders.filter(({ id }) => !known.has(id)), ...open.orders].sort((one, two) => two.id - one.id) }
}
