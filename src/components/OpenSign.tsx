import { useEffect, useState } from 'react'
import type { SiteSettings } from '../data/types'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'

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

/** The wooden board on the shop door: open or closed now, when it opens next, and the hours. */
export function OpenSign() {
  const { t, pick, lang } = useLanguage()
  const site = useSite()
  // Looks at the clock again every minute.
  const [, setMinute] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setMinute((value) => value + 1), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const { open, inDays, next } = readClock(site.openTimes)
  const weekday = new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' }).format(next)

  return (
    <div className="sign-hang relative mx-auto w-full max-w-xl pt-14 text-white lg:mr-0">
      <span aria-hidden="true" className="absolute left-1/2 top-0 z-20 h-4 w-4 -translate-x-1/2 rounded-full bg-gradient-to-br from-[#f0cf94] to-[#8b6230] shadow-md" />
      <span aria-hidden="true" className="rope sign-rope" />
      <span aria-hidden="true" className="rope sign-rope sign-rope-left" />
      <span aria-hidden="true" className="sign-ring left-[15%]" />
      <span aria-hidden="true" className="sign-ring left-[85%]" />
      <div className="door-sign relative px-6 py-8 text-center sm:px-10 md:max-lg:px-4">
        <p className="carved flex items-center justify-center gap-3 text-2xl font-extrabold leading-tight sm:text-4xl md:max-lg:text-2xl">
          <span aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 rounded-full ${open ? 'bg-[#7ddc8e] shadow-[0_0_12px_2px_rgba(125,220,142,.7)]' : 'bg-[#ef8a80]'}`} />
          {open ? t.contactPage.openNow : t.contactPage.closedNow}
        </p>
        {!open && <p className="mt-3 text-lg font-bold leading-snug sm:text-xl md:max-lg:text-base">{t.contactPage.opensNext(inDays, weekday, pick(site.openTimes.fromLabel))}</p>}
        <p className={`${open ? 'mt-3' : 'mt-1.5'} leading-relaxed text-white/90 [text-wrap:balance] sm:text-lg md:max-lg:text-sm`}>{pick(site.hours)}</p>
      </div>
    </div>
  )
}
