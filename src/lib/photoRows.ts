import type { Photo } from '../data/types'

/** Width divided by height. A photo without a saved size counts as a normal 4:3 photo; extreme shapes are cut a little. */
export const ratioOf = ({ width, height }: Photo) => (width && height ? Math.min(2, Math.max(0.7, width / height)) : 4 / 3)

export type RowPlan = {
  /** How wide a row should become, as the sum of its photo ratios. The values take turns, so rows differ in height. */
  targets: number[]
  /** Most photos in one row. */
  max: number
}
export const ROW_PLANS = {
  phone: { targets: [1.15], max: 2 },
  tablet: { targets: [1.9, 2.6], max: 3 },
  wide: { targets: [2.6, 3.9], max: 4 },
} satisfies Record<string, RowPlan>

/**
 * Puts photos of any shape in rows, keeping their order. Photos in a row share its width by their
 * ratio, so they get the same height without being cut: tall photos stand together, wide ones get room.
 */
export function photoRows<T>(items: T[], ratio: (item: T) => number, { targets, max }: RowPlan): T[][] {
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
  if (max > 2 && rows.length > 1 && (last.length === 1 || sum(last) < targets[0] * 0.75)) {
    const both = rows.splice(-2).flat()
    const half = both.length <= 3 ? both.length : Math.ceil(both.length / 2)
    rows.push(both.slice(0, half))
    if (half < both.length) rows.push(both.slice(half))
  }
  return rows
}
