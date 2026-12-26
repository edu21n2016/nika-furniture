import { useEffect, useRef, useState } from 'react'
import { Check, Link2, Share2 } from 'lucide-react'
import { useLanguage } from '../i18n'
import { copyText, shareLinks } from '../lib/contact'
import { TelegramIcon, WhatsAppIcon } from './Icons'

/** Sends a page to family or friends. Phones open their own share sheet; computers get a small list. */
export function ShareButton({ name, url }: { name: string; url: string }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const text = t.product.shareText(name)
  const links = shareLinks(text, url)

  useEffect(() => {
    if (!open) return undefined
    const onPress = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    window.addEventListener('pointerdown', onPress)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPress)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const share = () => {
    setCopied(false)
    // Closing the phone's share sheet without choosing counts as an error; nothing to do then.
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) navigator.share({ title: name, text, url }).catch(() => undefined)
    else setOpen((value) => !value)
  }
  const item = 'flex h-11 w-full items-center gap-3 whitespace-nowrap rounded-ui px-3 text-sm font-medium text-ink hover:bg-brand hover:text-white'
  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button ref={buttonRef} type="button" onClick={share} aria-expanded={open} className="chip gap-2">
        <Share2 size={16} aria-hidden="true" /> {t.product.share}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-20 mt-2 min-w-44 animate-fade-up rounded-ui border border-ink/10 bg-card p-1.5 shadow-lift">
          <a href={links.telegram} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className={item}>
            <TelegramIcon /> {t.contact.telegram}
          </a>
          <a href={links.whatsapp} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className={item}>
            <WhatsAppIcon /> {t.contact.whatsapp}
          </a>
          <button type="button" onClick={() => void copyText(url).then(setCopied)} className={item}>
            {copied ? <Check size={18} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />}
            <span aria-live="polite">{copied ? t.product.linkCopied : t.product.copyLink}</span>
          </button>
        </div>
      )}
    </div>
  )
}
