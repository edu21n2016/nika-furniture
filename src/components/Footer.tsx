import { Link } from 'react-router-dom'
import { ArrowUp, Mail, MapPin, Phone } from 'lucide-react'
import { mapLink, site } from '../config/site'
import { getRooms } from '../data/api'
import { useApi } from '../hooks/useApi'
import { useLanguage } from '../i18n'
import { telLink } from '../lib/contact'
import { SearchBox } from './SearchBox'
import { FacebookIcon, InstagramIcon, TelegramIcon, TikTokIcon } from './Icons'

export function Footer() {
  const { t, pick } = useLanguage()
  const { data: rooms } = useApi(getRooms)

  const socials = [
    { href: site.socials.tiktok, label: 'TikTok', icon: <TikTokIcon /> },
    { href: site.socials.instagram, label: 'Instagram', icon: <InstagramIcon /> },
    { href: site.socials.facebook, label: 'Facebook', icon: <FacebookIcon /> },
    { href: `https://t.me/${site.telegram}`, label: 'Telegram', icon: <TelegramIcon /> },
  ]
  const heading = 'kicker text-wood-light'
  const link = 'text-sm text-white/70 transition hover:text-white'

  return (
    <footer className="relative z-10 bg-ink text-white">
      {/* Statement + "Find a piece" search. */}
      <div className="container-site grid gap-10 border-b border-white/10 py-16 sm:py-20 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-20">
        <p className="font-display text-4xl font-medium leading-[1.05] tracking-[-.02em] sm:text-5xl lg:text-6xl">{t.footer.statement}</p>
        <div>
          <h2 className={heading}>{t.search.label}</h2>
          <SearchBox dark className="mt-5" />
        </div>
      </div>

      <div className="container-site grid gap-12 py-14 sm:py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Link to="/" className="inline-flex items-center gap-4" aria-label="ANIKA — home">
            <img src="/media/logo-mark.webp" alt="" width={56} height={48} loading="lazy" className="h-12 w-auto rounded-md" />
            <span className="font-display text-2xl leading-tight">
              ANIKA
              <span className="block text-sm text-white/60">Furniture &amp; Wood Work</span>
            </span>
          </Link>
          <p className="mt-6 max-w-xs text-sm leading-7 text-white/60">{t.footer.tagline}</p>
          <div className="mt-6 flex gap-2">
            {socials.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                aria-label={social.label}
                className="grid h-10 w-10 place-items-center rounded-ui border border-white/15 text-white/80 transition hover:border-brand hover:bg-brand hover:text-white"
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h2 className={heading}>{t.footer.explore}</h2>
          <ul className="mt-5 space-y-3">
            {[
              ['/showroom', t.nav.showroom],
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
          <ul className="mt-5 space-y-3">
            {rooms?.map((room) => (
              <li key={room.slug}>
                <Link to={`/showroom?room=${room.slug}`} className={link}>
                  {pick(room.name)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className={heading}>{t.footer.visit}</h2>
          <ul className="mt-5 space-y-4 text-sm text-white/70">
            <li>
              <a href={mapLink} target="_blank" rel="noreferrer" className="flex gap-3 transition hover:text-white">
                <MapPin size={16} className="mt-0.5 shrink-0" />
                <span>
                  {pick(site.address)}
                  <span className="block text-white/50">{pick(site.hours)}</span>
                </span>
              </a>
            </li>
            <li>
              <a href={telLink()} className="flex gap-3 transition hover:text-white">
                <Phone size={16} className="mt-0.5 shrink-0" /> {site.phone.display}
              </a>
            </li>
            <li>
              <a href={`mailto:${site.email}`} className="flex gap-3 transition hover:text-white">
                <Mail size={16} className="mt-0.5 shrink-0" /> {site.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-4 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.fullName}. {t.footer.rights}
          </p>
          <a href="#top" className="inline-flex items-center gap-2 transition hover:text-white">
            {t.footer.backToTop} <ArrowUp size={14} />
          </a>
        </div>
      </div>
    </footer>
  )
}
