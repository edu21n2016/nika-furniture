import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { MessageCircle, Phone, X } from 'lucide-react'
import { useLanguage } from '../i18n'
import { copyText, telegramLink, telLink, whatsappLink } from '../lib/contact'
import { TelegramIcon, WhatsAppIcon } from './Icons'

/** Small chat button in the corner on phones and tablets, so contacting ANIKA is always one tap away. */
export function FloatingContact() {
  const { t } = useLanguage()
  const { pathname, key } = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => setOpen(false), [key])

  // The contact page and product pages already show every option on screen.
  if (pathname === '/contact' || pathname.startsWith('/showroom/')) return null

  const message = t.contact.generalMessage
  const item = 'flex h-12 items-center gap-3 rounded-ui bg-card pl-4 pr-5 text-sm font-medium text-ink shadow-lift'

  return (
    <div className="floating-contact fixed bottom-5 right-4 z-30 flex flex-col items-end gap-2 lg:hidden">
      {open && (
        <div className="flex animate-fade-up flex-col items-end gap-2">
          <a href={telLink()} className={item}>
            <Phone size={18} className="text-accent" /> {t.contact.call}
          </a>
          <a href={telegramLink(message)} target="_blank" rel="noreferrer" onClick={() => void copyText(message)} className={item}>
            <TelegramIcon className="text-[#229ED9]" /> {t.contact.telegram}
          </a>
          <a href={whatsappLink(message)} target="_blank" rel="noreferrer" className={item}>
            <WhatsAppIcon className="text-[#25D366]" /> {t.contact.whatsapp}
          </a>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? t.common.close : t.nav.cta}
        className="grid h-14 w-14 place-items-center rounded-ui bg-brand text-white shadow-lift transition hover:bg-brand-dark"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </div>
  )
}
