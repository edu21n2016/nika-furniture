import { useEffect, useState } from 'react'
import type { SiteSettings } from '../data/types'
import { useSite } from './useSite'

const DAY = 24 * 60 * 60 * 1000

/** Open at this moment? If not, when next? By the clock in Addis Ababa (UTC+3, no summer time). */
function readClock({ days, from, to }: SiteSettings['openTimes']) {
  const now = new Date(Date.now() + 3 * 60 * 60 * 1000)
  const hour = now.getUTCHours() + now.getUTCMinutes() / 60
  const openToday = days.includes(now.getUTCDay())
  if (openToday && hour >= from && hour < to) return { open: true, inDays: 0, next: now }
  let inDays = openToday && hour < from ? 0 : 1
  while (inDays < 7 && !days.includes((now.getUTCDay() + inDays) % 7)) inDays += 1
  return { open: false, inDays, next: new Date(now.getTime() + inDays * DAY) }
}

/** Is the shop open? Looks at the clock again every minute. */
export function useOpenNow() {
  const site = useSite()
  const [, setMinute] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setMinute((value) => value + 1), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  return readClock(site.openTimes)
}
