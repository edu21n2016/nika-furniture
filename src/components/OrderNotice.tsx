import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CheckCircle2, CircleAlert, X } from 'lucide-react'
import { hasBackend } from '../data/api'
import { forgetRefused, onOrderNews, refusedOrders, sendWaiting, type OrderNews } from '../data/outbox'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'
import { telLink } from '../lib/contact'

/** Phones do not always tell when the line is back, so the open page looks by itself, less and less often. */
const PAUSES = [20_000, 60_000, 5 * 60_000, 15 * 60_000]

/** Sends orders that waited for the internet, and says so when one has gone out. */
export function OrderNotice() {
  const { t } = useLanguage()
  const site = useSite()
  const { pathname } = useLocation()
  const [news, setNews] = useState<OrderNews | null>(null)

  useEffect(() => {
    if (!hasBackend) return undefined
    let timer: number | undefined
    let pause = 0
    let next = 0
    let stopped = false
    const again = async () => {
      window.clearTimeout(timer)
      next = Infinity
      const left = await sendWaiting().catch(() => 1)
      if (stopped) return
      const wait = PAUSES[left ? Math.min(pause, PAUSES.length - 1) : 0]
      pause = left ? pause + 1 : 0
      window.clearTimeout(timer)
      next = Date.now() + wait
      timer = window.setTimeout(again, wait)
    }
    const online = () => {
      pause = 0
      void again()
    }
    // Timers sleep while the phone shows another app.
    const seen = () => document.visibilityState === 'visible' && Date.now() >= next && void again()
    void again()
    window.addEventListener('online', online)
    document.addEventListener('visibilitychange', seen)
    const stop = onOrderNews(setNews)
    // The helper in the background may have had bad news while no page was open.
    void refusedOrders().then((orders) => orders.length && setNews('refused'))
    return () => {
      stopped = true
      window.clearTimeout(timer)
      window.removeEventListener('online', online)
      document.removeEventListener('visibilitychange', seen)
      stop()
    }
  }, [])

  useEffect(() => {
    if (news !== 'sent') return undefined
    const timer = window.setTimeout(() => setNews(null), 8000)
    return () => window.clearTimeout(timer)
  }, [news])

  // The Contact page shows on its own paper that the order was sent.
  const shown = news && !(news === 'sent' && pathname === '/contact')
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4">
      {shown && (
        <div className="pointer-events-auto flex max-w-md animate-fade-up items-center gap-3 rounded-ui bg-card py-2 pl-4 pr-1 text-ink shadow-lift">
          {news === 'sent' ? <CheckCircle2 size={22} className="shrink-0 text-[#2f7a4f]" /> : <CircleAlert size={22} className="shrink-0 text-accent" />}
          <p className="py-1.5 font-semibold leading-snug">
            {news === 'sent' ? (
              t.contactPage.laterSent
            ) : (
              <>
                {t.contactPage.laterRefused}{' '}
                <a href={telLink(site)} className="whitespace-nowrap text-accent underline underline-offset-4">
                  {site.phone.display}
                </a>
              </>
            )}
          </p>
          <button type="button" onClick={() => {
              if (news === 'refused') void forgetRefused()
              setNews(null)
            }} aria-label={t.common.close} className="btn-icon shrink-0 text-ink-soft hover:text-accent">
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
