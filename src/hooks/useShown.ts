import { useState } from 'react'
import { useLocation } from 'react-router-dom'

/** How many are open on each visited address, so the Back button returns to the same list. */
const opened = new Map<string, number>()

/** A long list, one page at a time. `limit` never leaves only one to three behind the button. */
export function useShown(total: number, page = 12) {
  const { key } = useLocation()
  const [, redraw] = useState(0)
  const open = opened.get(key) ?? page
  const limit = total <= open + 3 ? total : open
  const showMore = () => {
    opened.set(key, limit + page)
    redraw((value) => value + 1)
  }
  return { limit, showMore, more: total > limit }
}
