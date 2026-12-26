import { useEffect, useRef } from 'react'
import { useLanguage } from '../i18n'
import { ContactActions } from './ContactActions'
import { LampArt, PlantArt } from './TvSceneArt'

/** Visitors who did not find their piece are invited to a sofa: words on its back, and each seat is a way to contact the shop. `note` replaces the usual text, `message` the greeting in the chat. */
export function AskSofa({ note, message }: { note?: string; message?: string }) {
  const { t } = useLanguage()
  const sofaRef = useRef<HTMLDivElement>(null)

  // The seats are the contact buttons, so the floating chat button steps aside while they are on screen.
  useEffect(() => {
    if (!sofaRef.current) return undefined
    const { classList } = document.documentElement
    const observer = new IntersectionObserver((entries) => classList.toggle('sofa-in-view', entries[entries.length - 1].isIntersecting), { threshold: 0.15 })
    observer.observe(sofaRef.current)
    return () => {
      observer.disconnect()
      classList.remove('sofa-in-view')
    }
  }, [])

  return (
    <div className="flex w-full items-end justify-center gap-6 xl:gap-10">
      <div className="on-floor hidden shrink-0 lg:block">
        <LampArt className="relative h-[23rem]" />
      </div>
      <div ref={sofaRef} className="sofa w-full max-w-4xl">
        <div className="sofa-back">
          <h2 className="text-[1.7rem] font-extrabold leading-tight sm:text-4xl lg:text-5xl">{t.showroom.askTitle}</h2>
          <p className="mt-3 max-w-lg leading-relaxed text-white/90 [text-wrap:balance] sm:text-lg">{note ?? t.showroom.askLead}</p>
          <span aria-hidden="true" className="sofa-pillow">
            <img src="/media/logo-mark.webp" alt="" width={56} height={48} loading="lazy" className="logo-mark w-14" />
          </span>
        </div>
        <div className="sofa-seats">
          <ContactActions variant="seats" message={message} channels={['call', 'telegram', 'whatsapp']} />
        </div>
        <span aria-hidden="true" className="sofa-arm left-0" />
        <span aria-hidden="true" className="sofa-arm sofa-arm-right right-0" />
        <span aria-hidden="true" className="sofa-base" />
        <span aria-hidden="true" className="sofa-leg left-[7%]" />
        <span aria-hidden="true" className="sofa-leg right-[7%] -scale-x-100" />
      </div>
      <div className="on-floor hidden shrink-0 lg:block">
        <PlantArt className="relative h-[17rem] overflow-visible" />
      </div>
    </div>
  )
}
