import { useChatAside } from '../hooks/useChatAside'
import { useLanguage } from '../i18n'
import { ContactActions } from './ContactActions'
import { Sofa } from './Sofa'

/** Visitors are invited to a sofa: words on its back, and each seat is a way to contact the shop. `title` and `note` replace the usual words (for a piece they did not find), `message` the greeting in the chat. */
export function AskSofa({ title, note, message }: { title?: string; note?: string; message?: string }) {
  const { t } = useLanguage()
  const sofaRef = useChatAside<HTMLDivElement>()

  return (
    <Sofa
      ref={sofaRef}
      pillow={
        <span aria-hidden="true" className="sofa-pillow">
          <img src="/media/logo-mark.webp" alt="" width={56} height={48} loading="lazy" className="logo-mark w-14" />
        </span>
      }
      seats={<ContactActions variant="seats" message={message} channels={['call', 'telegram', 'whatsapp']} />}
    >
      <h2 className="text-[1.7rem] font-extrabold leading-tight sm:text-4xl lg:text-5xl">{title ?? t.showroom.askTitle}</h2>
      <p className="mt-3 max-w-lg leading-relaxed text-white/90 [text-wrap:balance] sm:text-lg">{note ?? t.showroom.askLead}</p>
    </Sofa>
  )
}
