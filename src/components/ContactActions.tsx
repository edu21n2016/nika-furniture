import { useEffect, useState } from 'react'
import { ArrowUpRight, Mail, Phone } from 'lucide-react'
import { site } from '../config/site'
import { useLanguage } from '../i18n'
import { copyText, emailLink, telegramLink, telLink, whatsappLink, type Channel } from '../lib/contact'
import { TelegramIcon, WhatsAppIcon } from './Icons'

type Props = {
  /** Pre-filled chat / email text. Defaults to a general greeting. */
  message?: string
  /** Product name, used in the email subject. */
  subject?: string
  /** `buttons`: a row. `seats`: the seats of the sofa (AskSofa). `cards`: large tiles for the contact page. `bar`: equal widths, for the fixed bar on phones. */
  variant?: 'buttons' | 'cards' | 'bar' | 'seats'
  channels?: Channel[]
}

const icons = {
  call: <Phone size={18} />,
  telegram: <TelegramIcon />,
  whatsapp: <WhatsAppIcon />,
  email: <Mail size={18} />,
}

/** Call / Telegram / WhatsApp / Email, with the message pre-filled where the app allows it. */
export function ContactActions({ message, subject, variant = 'buttons', channels = ['call', 'telegram', 'whatsapp', 'email'] }: Props) {
  const { t } = useLanguage()
  const [copied, setCopied] = useState(false)
  const text = message ?? t.contact.generalMessage

  useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 4500)
    return () => window.clearTimeout(timer)
  }, [copied])

  const items: Record<Channel, { href: string; label: string; detail: string; title: string; external: boolean; onClick?: () => void }> = {
    call: { href: telLink(), label: t.contact.call, title: t.contactPage.channels.call, detail: site.phone.display, external: false },
    telegram: {
      href: telegramLink(),
      label: t.contact.telegram,
      title: t.contactPage.channels.telegram,
      detail: `@${site.telegram}`,
      external: true,
      onClick: () => void copyText(text).then((ok) => ok && setCopied(true)),
    },
    whatsapp: { href: whatsappLink(text), label: t.contact.whatsapp, title: t.contactPage.channels.whatsapp, detail: site.phone.display, external: true },
    email: { href: emailLink(t.contact.emailSubject(subject), text), label: t.contact.email, title: t.contactPage.channels.email, detail: site.email, external: false },
  }

  const toast = copied && (
    <p role="status" className={`text-sm text-ink-soft ${variant === 'bar' ? 'pb-2' : 'mt-4'}`}>
      {t.contact.copied}
    </p>
  )

  if (variant === 'cards') {
    return (
      <div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 min-[1400px]:grid-cols-2">
          {channels.map((channel) => {
            const item = items[channel]
            return (
              <a
                key={channel}
                href={item.href}
                onClick={item.onClick}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noreferrer' : undefined}
                className="group flex items-center gap-4 rounded-ui border border-ink/15 bg-card p-5 transition-colors hover:border-ink"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-ui bg-brand-soft text-accent transition group-hover:bg-brand group-hover:text-white">
                  {icons[channel]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-ink">{item.title}</span>
                  <span className="mt-0.5 block truncate text-sm text-ink-muted">{item.detail}</span>
                </span>
                <ArrowUpRight size={18} className="text-ink-muted transition group-hover:text-accent" />
              </a>
            )
          })}
        </div>
        {toast}
      </div>
    )
  }

  if (variant === 'seats') {
    return (
      <>
        <div className="grid grid-cols-3 gap-[3px]">
          {channels.map((channel) => {
            const item = items[channel]
            return (
              <a key={channel} href={item.href} onClick={item.onClick} target={item.external ? '_blank' : undefined} rel={item.external ? 'noreferrer' : undefined} className="sofa-seat">
                {icons[channel]}
                {item.label}
              </a>
            )
          })}
        </div>
        {copied && (
          <p role="status" className="sofa-note">
            {t.contact.copied}
          </p>
        )}
      </>
    )
  }

  const bar = variant === 'bar'
  // Three buttons share one line on phones.
  const oneLine = channels.length === 3
  return (
    <div>
      {bar && toast}
      <div className={bar ? 'grid grid-cols-3 gap-2' : oneLine ? 'grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-3' : 'flex flex-wrap gap-3'}>
        {channels.map((channel, index) => {
          const item = items[channel]
          return (
            <a
              key={channel}
              href={item.href}
              onClick={item.onClick}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noreferrer' : undefined}
              className={`btn ${index === 0 ? 'btn-primary' : 'btn-outline'} ${bar ? 'gap-1.5 px-1 text-sm' : oneLine ? 'max-sm:gap-1.5 max-sm:px-1 max-sm:text-sm' : ''}`}
            >
              {icons[channel]}
              {item.label}
            </a>
          )
        })}
      </div>
      {!bar && toast}
    </div>
  )
}
