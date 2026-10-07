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
  /** `buttons`: a row of pills. `cards`: large tiles for the contact page. */
  variant?: 'buttons' | 'cards'
  /** Use light-on-dark styling. */
  dark?: boolean
  channels?: Channel[]
}

const icons = {
  call: <Phone size={18} />,
  telegram: <TelegramIcon />,
  whatsapp: <WhatsAppIcon />,
  email: <Mail size={18} />,
}

/** Call / Telegram / WhatsApp / Email, with the message pre-filled where the app allows it. */
export function ContactActions({ message, subject, variant = 'buttons', dark = false, channels = ['call', 'telegram', 'whatsapp', 'email'] }: Props) {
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
    <p role="status" className={`mt-4 text-sm ${dark ? 'text-white/80' : 'text-ink-soft'}`}>
      {t.contact.copied}
    </p>
  )

  if (variant === 'cards') {
    return (
      <div>
        <div className="grid gap-3 sm:grid-cols-2">
          {channels.map((channel) => {
            const item = items[channel]
            return (
              <a
                key={channel}
                href={item.href}
                onClick={item.onClick}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noreferrer' : undefined}
                className="group flex items-center gap-4 rounded-xl border border-ink/10 bg-white p-5 transition duration-300 ease-soft hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-card"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">
                  {icons[channel]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-ink">{item.title}</span>
                  <span className="mt-0.5 block truncate text-sm text-ink-muted">{item.detail}</span>
                </span>
                <ArrowUpRight size={18} className="text-ink-muted transition group-hover:text-brand" />
              </a>
            )
          })}
        </div>
        {toast}
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2.5">
        {channels.map((channel, index) => {
          const item = items[channel]
          const primary = index === 0
          const style = dark ? (primary ? 'btn-light' : 'btn-ghost-light') : primary ? 'btn-primary' : 'btn-outline'
          return (
            <a
              key={channel}
              href={item.href}
              onClick={item.onClick}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noreferrer' : undefined}
              className={`btn ${style}`}
            >
              {icons[channel]}
              {item.label}
            </a>
          )
        })}
      </div>
      {toast}
    </div>
  )
}
