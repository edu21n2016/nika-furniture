import { useLanguage } from '../i18n'
import { ContactActions } from './ContactActions'

/** A workshop order ticket: visitors who did not find their piece can ask for it to be made. `note` replaces the usual text. */
export function OrderTicket({ note }: { note?: string }) {
  const { t } = useLanguage()
  return (
    <div className="ticket mx-auto flex max-w-5xl flex-col gap-6 px-3 pb-4 pt-12 sm:p-8 sm:pl-24 lg:flex-row lg:items-center lg:justify-between lg:gap-10 lg:py-11 lg:pl-28 lg:pr-12">
      <span aria-hidden="true" className="ticket-hole absolute left-6 top-5 sm:left-9 sm:top-1/2 sm:-translate-y-1/2" />
      <span aria-hidden="true" className="absolute inset-y-4 left-[4.5rem] hidden border-l-2 border-dashed border-[#2b1307]/35 sm:block lg:left-20" />
      <div className="max-sm:px-2">
        <h2 className="text-2xl font-extrabold leading-tight sm:text-3xl lg:text-4xl">{t.showroom.askTitle}</h2>
        <p className="mt-3 max-w-md leading-relaxed">{note ?? t.showroom.askLead}</p>
      </div>
      <div className="lg:shrink-0">
        <ContactActions channels={['call', 'telegram', 'whatsapp']} />
      </div>
    </div>
  )
}
