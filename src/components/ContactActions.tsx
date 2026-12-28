import { Fragment, useEffect, useState } from 'react'
import { Mail, Phone } from 'lucide-react'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'
import { copyText, emailLink, openChannels, telegramLink, telLink, whatsappLink, type Channel } from '../lib/contact'
import { readableNumber } from '../lib/phone'
import { TelegramIcon, WhatsAppIcon } from './Icons'

type Props = {
  /** Pre-filled chat / email text. Defaults to a general greeting. */
  message?: string
  /** Product name, used in the email subject. */
  subject?: string
  /** `buttons`: a row. `seats`: the seats of the sofa (AskSofa). `board`: one walnut board with four brass plates, for the contact page. `bar`: equal widths, for the fixed bar on phones. */
  variant?: 'buttons' | 'board' | 'bar' | 'seats'
  channels?: Channel[]
  /** Called when the visitor opens one of the apps. */
  onOpen?: () => void
}

const icons = {
  call: <Phone size={18} />,
  telegram: <TelegramIcon />,
  whatsapp: <WhatsAppIcon />,
  email: <Mail size={18} />,
}

/** Call / Telegram / WhatsApp / Email, with the message pre-filled where the app allows it. */
export function ContactActions({ message, subject, variant = 'buttons', channels: wanted = ['call', 'telegram', 'whatsapp', 'email'], onOpen }: Props) {
  const { t } = useLanguage()
  const site = useSite()
  const channels = openChannels(site, wanted)
  const [copied, setCopied] = useState(false)
  const text = message ?? t.contact.generalMessage

  useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 4500)
    return () => window.clearTimeout(timer)
  }, [copied])

  const items: Record<Channel, { href: string; label: string; detail: string; external: boolean; onClick?: () => void }> = {
    call: { href: telLink(site), label: t.contact.call, detail: site.phone.display, external: false },
    telegram: {
      href: telegramLink(site, text),
      label: t.contact.telegram,
      detail: `@${site.telegram}`,
      external: true,
      onClick: () => void copyText(text).then((ok) => ok && setCopied(true)),
    },
    whatsapp: { href: whatsappLink(site, text), label: t.contact.whatsapp, detail: `+${site.whatsapp}` === site.phone.tel ? site.phone.display : readableNumber(`+${site.whatsapp}`), external: true },
    email: { href: emailLink(site, t.contact.emailSubject(subject), text), label: t.contact.email, detail: site.email, external: false },
  }

  const open = (item: { onClick?: () => void }) => {
    item.onClick?.()
    onOpen?.()
  }

  const toast = copied && (
    <p role="status" className={`text-sm text-ink-soft ${variant === 'bar' ? 'pb-2' : 'mt-4'}`}>
      {t.contact.copied}
    </p>
  )

  if (variant === 'board') {
    return (
      <div>
        <div className="brass-board">
          {channels.map((channel) => {
            const item = items[channel]
            return (
              <a key={channel} href={item.href} onClick={() => open(item)} target={item.external ? '_blank' : undefined} rel={item.external ? 'noreferrer' : undefined} className="brass-link">
                <span className="brass-plate">{icons[channel]}</span>
                <span className="min-w-0">
                  <span className="block text-lg font-extrabold leading-tight sm:text-xl">{item.label}</span>
                  <span className="mt-1 block text-[13px] leading-snug text-white/85 sm:text-[15px] flat:!text-[13px]">
                    {/* A long email address may break after the @. */}
                    {item.detail.split(/(?<=.@)/).map((piece) => (
                      <Fragment key={piece}>
                        {piece}
                        <wbr />
                      </Fragment>
                    ))}
                  </span>
                </span>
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
        <div className="grid auto-cols-fr grid-flow-col gap-[3px]">
          {channels.map((channel) => {
            const item = items[channel]
            return (
              <a key={channel} href={item.href} onClick={() => open(item)} target={item.external ? '_blank' : undefined} rel={item.external ? 'noreferrer' : undefined} className="sofa-seat">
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
  const oneLine = channels.length <= 3
  return (
    <div>
      {bar && toast}
      <div className={bar ? 'grid auto-cols-fr grid-flow-col gap-2' : oneLine ? 'grid auto-cols-fr grid-flow-col gap-2 sm:flex sm:flex-wrap sm:gap-3' : 'flex flex-wrap gap-3'}>
        {channels.map((channel, index) => {
          const item = items[channel]
          return (
            <a
              key={channel}
              href={item.href}
              onClick={() => open(item)}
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
