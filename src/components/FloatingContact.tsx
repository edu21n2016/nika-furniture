import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { MessageCircle, Phone, X } from 'lucide-react'
import { useDismiss } from '../hooks/useDismiss'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'
import { copyText, telegramLink, telLink, whatsappLink } from '../lib/contact'
import { TelegramIcon, WhatsAppIcon } from './Icons'

/** Small chat button in the corner on phones and tablets, so contacting ANIKA is always one tap away. */
export function FloatingContact() {
  const { t } = useLanguage()
  const site = useSite()
  const { pathname, key } = useLocation()
  const [open, setOpen] = useState(false)

  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  useDismiss(open, () => setOpen(false), wrapRef, buttonRef)
  // Someone who scrolls down is looking at the pieces, so the button leaves their prices free. Scrolling up brings it back.
  const [away, setAway] = useState(false)

  useEffect(() => setOpen(false), [key])
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const moved = window.scrollY - last
      if (Math.abs(moved) < 8) return
      last = window.scrollY
      setAway(moved > 0 && last > 80)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // The contact page and product pages already show every option on screen.
  if (pathname === '/contact' || pathname.startsWith('/showroom/')) return null

  const message = t.contact.generalMessage
  const item = 'flex h-12 items-center gap-3 rounded-ui bg-card pl-4 pr-5 text-sm font-medium text-ink shadow-lift'

  return (
    <div ref={wrapRef} className={`floating-contact ${away && !open ? 'floating-away' : ''} fixed bottom-5 right-4 z-30 flex flex-col items-end gap-2 lg:hidden`}>
      {open && (
        <div className="flex animate-fade-up flex-col items-end gap-2">
          <a href={telLink(site)} className={item}>
            <Phone size={18} className="text-accent" /> {t.contact.call}
          </a>
          {site.telegram && (
            <a href={telegramLink(site, message)} target="_blank" rel="noreferrer" onClick={() => void copyText(message)} className={item}>
              <TelegramIcon className="text-[#229ED9]" /> {t.contact.telegram}
            </a>
          )}
          {site.whatsapp && (
            <a href={whatsappLink(site, message)} target="_blank" rel="noreferrer" className={item}>
              <WhatsAppIcon className="text-[#25D366]" /> {t.contact.whatsapp}
            </a>
          )}
        </div>
      )}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? t.common.close : t.nav.cta}
        className="grid h-12 w-12 place-items-center rounded-ui bg-brand text-white shadow-lift transition hover:bg-brand-dark"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </div>
  )
}
