import type { Photo } from '../data/types'

/** Width divided by height. A photo without a saved size counts as a normal 4:3 photo; extreme shapes are cut a little. */
export const ratioOf = ({ width, height }: Photo) => (width && height ? Math.min(2, Math.max(0.7, width / height)) : 4 / 3)

/** The widest place for a piece in the rows. A very wide photo would otherwise be more than twice as big as the others. */
const WIDEST_PLACE = 1.3
export const placeOf = (photo: Photo) => Math.min(WIDEST_PLACE, ratioOf(photo))

export type RowPlan = {
  /** How wide a row should become, as the sum of its photo ratios. The values take turns, so rows differ in height. */
  targets: number[]
  /** Most photos in one row. */
  max: number
  /** One wide item may stand alone in the last row. */
  alone?: boolean
}
export const ROW_PLANS = {
  phone: { targets: [1.15], max: 2 },
  tablet: { targets: [1.9, 2.6], max: 3 },
  wide: { targets: [2.6, 3.9], max: 4 },
} satisfies Record<string, RowPlan>

/** Films are wider (16:9) or much taller (9:16) than photos. */
export const FILM_PLANS = {
  phone: { targets: [1.15], max: 2 },
  tablet: { targets: [3.4, 1.78], max: 4, alone: true },
  wide: { targets: [3.4, 5.2], max: 6 },
  low: { targets: [3.4], max: 6 },
} satisfies Record<string, RowPlan>

/**
 * Puts photos of any shape in rows, keeping their order. Photos in a row share its width by their
 * ratio, so they get the same height without being cut: tall photos stand together, wide ones get room.
 */
export function photoRows<T>(items: T[], ratio: (item: T) => number, { targets, max, alone = false }: RowPlan): T[][] {
  const rows: T[][] = []
  let row: T[] = []
  const sum = (list: T[]) => list.reduce((total, item) => total + ratio(item), 0)
  const target = () => targets[rows.length % targets.length]
  const close = () => {
    if (row.length) rows.push(row)
    row = []
  }
  for (const item of items) {
    const now = sum(row)
    const tooWide = Math.abs(now + ratio(item) - target()) > Math.abs(now - target())
    if (row.length >= (max > 2 ? 2 : 1) && tooWide) close()
    row.push(item)
    if (row.length === max || sum(row) >= target() * 0.92) close()
  }
  close()
  // Nothing is left alone or too tall at the end: share the last two rows again.
  const last = rows[rows.length - 1]
  if (max > 2 && rows.length > 1 && ((last.length === 1 && !(alone && sum(last) > 1.2)) || sum(last) < targets[0] * 0.75)) {
    const both = rows.splice(-2).flat()
    const half = both.length <= 3 ? both.length : Math.ceil(both.length / 2)
    rows.push(both.slice(0, half))
    if (half < both.length) rows.push(both.slice(half))
  }
  return rows
}
