import { useEffect, useState } from 'react'
import { site } from '../config/site'
import { useLanguage } from '../i18n'

/** Is the showroom open at this moment, by the clock in Addis Ababa (UTC+3, no summer time)? */
function isOpen() {
  const now = new Date(Date.now() + 3 * 60 * 60 * 1000)
  const hour = now.getUTCHours() + now.getUTCMinutes() / 60
  const { days, from, to } = site.openTimes
  return days.includes(now.getUTCDay()) && hour >= from && hour < to
}

/** The wooden board on the shop door: open or closed now, the hours and the phone number. */
export function OpenSign() {
  const { t, pick } = useLanguage()
  const [open, setOpen] = useState(isOpen)
  useEffect(() => {
    const timer = window.setInterval(() => setOpen(isOpen()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="relative mx-auto w-full max-w-xl pt-14 text-white">
      <span aria-hidden="true" className="absolute left-1/2 top-0 z-10 h-4 w-4 -translate-x-1/2 rounded-full bg-gradient-to-br from-[#f0cf94] to-[#8b6230] shadow-md" />
      <span aria-hidden="true" className="rope absolute left-1/2 top-2 h-2 w-[37%] origin-left rotate-[24deg] sm:rotate-[15deg]" />
      <span aria-hidden="true" className="rope absolute right-1/2 top-2 h-2 w-[37%] origin-right -rotate-[24deg] sm:-rotate-[15deg]" />
      <div className="door-sign relative px-6 py-8 text-center sm:px-10">
        <p className="carved flex items-center justify-center gap-3 text-2xl font-extrabold leading-tight sm:text-4xl">
          <span aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 rounded-full ${open ? 'bg-[#7ddc8e] shadow-[0_0_12px_2px_rgba(125,220,142,.7)]' : 'bg-[#ef8a80]'}`} />
          {open ? t.contactPage.openNow : t.contactPage.closedNow}
        </p>
        <p className="mt-3 leading-relaxed text-white/90">{pick(site.hours)}</p>
        <a href={`tel:${site.phone.tel}`} className="mt-3 inline-flex min-h-11 items-center text-2xl font-bold tabular-nums underline-offset-8 hover:underline">
          {site.phone.display}
        </a>
      </div>
    </div>
  )
}
