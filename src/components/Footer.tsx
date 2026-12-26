import { Link } from 'react-router-dom'
import { ArrowUp, Mail, MapPin, Phone } from 'lucide-react'
import { mapLink, site } from '../config/site'
import { getRooms } from '../data/api'
import { useApi } from '../hooks/useApi'
import { useLanguage } from '../i18n'
import { telLink } from '../lib/contact'
import { FacebookIcon, InstagramIcon, TelegramIcon, TikTokIcon } from './Icons'
import { WoodLetters } from './wood/WoodLetters'

export function Footer() {
  const { t, pick } = useLanguage()
  const { data: rooms } = useApi(getRooms)

  const socials = [
    { href: site.socials.tiktok, label: 'TikTok', icon: <TikTokIcon /> },
    { href: site.socials.instagram, label: 'Instagram', icon: <InstagramIcon /> },
    { href: site.socials.facebook, label: 'Facebook', icon: <FacebookIcon /> },
    { href: `https://t.me/${site.telegram}`, label: 'Telegram', icon: <TelegramIcon /> },
  ]
  const heading = 'label'
  const link = 'text-[15px] text-ink-soft underline-offset-4 transition-colors hover:text-accent hover:underline'

  return (
    <footer className="workshop-glow relative z-10">
      <div className="container-site grid grid-cols-2 gap-x-6 gap-y-12 pb-14 pt-16 sm:pt-20 lg:grid-cols-[1.9fr_.7fr_.9fr_1.3fr] lg:gap-x-12 lg:pb-16">
        <div className="col-span-2 lg:col-span-1 lg:pr-8">
          <p className="h-display text-3xl sm:text-4xl">{t.footer.statement}</p>
          <div className="mt-8 flex gap-2">
            {socials.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                aria-label={social.label}
                className="btn-icon border border-ink/25 text-ink hover:border-brand hover:bg-brand hover:text-white"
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

        <div className="col-span-2 lg:col-span-1">
          <h2 className={heading}>{t.footer.visit}</h2>
          <ul className="mt-5 space-y-4 text-[15px] text-ink-soft">
            <li>
              <a href={mapLink} target="_blank" rel="noreferrer" className="flex gap-3 transition-colors hover:text-accent">
                <MapPin size={16} className="mt-1 shrink-0" />
                <span>
                  {pick(site.address)}
                  <span className="block text-ink-muted">{pick(site.hours)}</span>
                </span>
              </a>
            </li>
            <li>
              <a href={telLink()} className="flex gap-3 transition-colors hover:text-accent">
                <Phone size={16} className="mt-1 shrink-0" /> {site.phone.display}
              </a>
            </li>
            <li>
              <a href={`mailto:${site.email}`} className="flex gap-3 transition-colors hover:text-accent">
                <Mail size={16} className="mt-1 shrink-0" /> {site.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* The letters overlap the bench top, so they stand on it. */}
      <WoodLetters className="relative z-10 -mb-5 h-[calc(min(100vw,1360px)*.235+34px)]" />
      <div aria-hidden="true" className="bench-top h-6" />
      <div className="bench-front">
        <div className="container-site flex flex-col gap-x-6 gap-y-1 py-4 pr-24 text-sm text-white sm:flex-row sm:items-center sm:justify-between lg:pr-10">
          <p className="carved">
            © {new Date().getFullYear()} {site.fullName}. {t.footer.rights}
          </p>
          <a href="#top" className="carved inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
            {t.footer.backToTop} <ArrowUp size={16} />
          </a>
        </div>
      </div>
    </footer>
  )
}
