import { Link } from 'react-router-dom'
import { ArrowUp, Mail, MapPin, Phone } from 'lucide-react'
import { getRooms } from '../data/api'
import { useApi } from '../hooks/useApi'
import { useChatAside } from '../hooks/useChatAside'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'
import { addressLine, mapLink, telLink } from '../lib/contact'
import { FacebookIcon, InstagramIcon, TelegramIcon, TikTokIcon } from './Icons'
import { WoodLetters } from './wood/WoodLetters'

export function Footer() {
  const { t, pick, lang } = useLanguage()
  const site = useSite()
  const { data: rooms } = useApi(getRooms)
  const footerRef = useChatAside<HTMLElement>()

  const socials = [
    { href: site.socials.tiktok, label: 'TikTok', icon: <TikTokIcon /> },
    { href: site.socials.instagram, label: 'Instagram', icon: <InstagramIcon /> },
    { href: site.socials.facebook, label: 'Facebook', icon: <FacebookIcon /> },
    { href: site.telegram && `https://t.me/${site.telegram}`, label: 'Telegram', icon: <TelegramIcon /> },
  ].filter((social) => social.href)
  const heading = 'label text-white'
  // Tall enough for a finger on touch screens.
  const link = 'inline-flex min-h-11 items-center text-[15px] text-white/80 underline-offset-4 transition-colors hover:text-white hover:underline lg:min-h-9'

  return (
    <footer ref={footerRef} className="footer-wood relative z-10 overflow-x-clip text-white">
      <div aria-hidden="true" className="shelf h-2" />
      <div className="container-site pt-10 sm:pt-14">
        <div className="footer-glass grid grid-cols-2 gap-x-6 gap-y-10 px-5 py-9 sm:px-10 sm:py-12 lg:grid-cols-[1.5fr_.7fr_.9fr_1.3fr] lg:gap-x-12">
          <div className="col-span-2 max-w-xs sm:col-span-1 sm:max-lg:-order-2">
            <WoodLetters className="z-10 -mb-1.5 -mt-5 h-[104px]" />
            <div aria-hidden="true" className="shelf h-2.5 rounded-[1px]" />
            <p className="mt-6 leading-relaxed text-white/90">{t.footer.statement}</p>
            <div className="mt-6 flex gap-2">
              {socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="btn-icon border border-white/35 text-white hover:border-brand hover:bg-brand"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          <div>
            <h2 className={heading}>{t.footer.explore}</h2>
            <ul className="mt-2">
              {[
                ['/showroom', t.nav.showroom],
              ['/showroom#results', t.search.label],
                ['/videos', t.nav.videos],
                ['/about', t.nav.about],
                ['/contact', t.nav.contact],
              ].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className={link}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className={heading}>{t.footer.rooms}</h2>
            <ul className="mt-2">
              {/* As many as the list beside it; the rest are in the Showroom. */}
              {rooms?.slice(0, 5).map((room) => (
                <li key={room.slug}>
                  <Link to={`/showroom?room=${room.slug}`} className={link}>
                    {pick(room.name)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 sm:col-span-1 sm:max-lg:-order-1">
            <h2 className={heading}>{t.footer.visit}</h2>
            <ul className="mt-2 text-[15px] text-white/80">
              <li>
                <a href={mapLink(site)} target="_blank" rel="noreferrer" className="flex gap-3 py-2.5 transition-colors hover:text-white">
                  <MapPin size={16} className="mt-1 shrink-0" />
                  <span>
                    {addressLine(site, lang)}
                    <span className="block text-white/70">{pick(site.hours)}</span>
                  </span>
                </a>
              </li>
              <li>
                <a href={telLink(site)} className="flex gap-3 py-2.5 transition-colors hover:text-white">
                  <Phone size={16} className="mt-1 shrink-0" /> {site.phone.display}
                </a>
              </li>
              {site.email && (
                <li>
                  <a href={`mailto:${site.email}`} className="flex gap-3 py-2.5 transition-colors hover:text-white">
                    <Mail size={16} className="mt-1 shrink-0" /> {site.email}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

      </div>
      <div className="container-site flex flex-col gap-x-6 gap-y-1 py-5 pr-24 text-sm sm:flex-row sm:items-center sm:justify-between lg:pr-10">
        <p className="carved">
          © {new Date().getFullYear()} {site.fullName}. {t.footer.rights}
        </p>
        <a href="#top" className="carved inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
          {t.footer.backToTop} <ArrowUp size={16} />
        </a>
      </div>
    </footer>
  )
}
