import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CheckCircle2, CircleAlert, MapPin, Pencil, Send } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { OpenSign } from '../components/OpenSign'
import { PageHeader } from '../components/SectionHeading'
import { mapEmbed, mapLink, site } from '../config/site'
import { getRooms, hasBackend, submitInquiry } from '../data/api'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'

type Form = { name: string; phone: string; room: string; message: string }
type Errors = Partial<Record<keyof Form, string>>
// Ethiopian mobile / landline numbers, with or without +251, spaces or dashes.
const PHONE = /^\+?[\d\s()-]{9,16}$/

function InquiryForm() {
  const { t, pick, lang } = useLanguage()
  const { data: rooms } = useApi(getRooms)
  const [form, setForm] = useState<Form>({ name: '', phone: '', room: '', message: '' })
  const [errors, setErrors] = useState<Errors>({})
  // idle → (no backend) handoff: choose an app | (backend) sending → sent / failed
  const [status, setStatus] = useState<'idle' | 'handoff' | 'sending' | 'sent' | 'failed'>('idle')

  // The answer is shorter than the form, so bring it back into view.
  const answerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (status === 'handoff' || status === 'sent') answerRef.current?.scrollIntoView({ block: 'center' })
  }, [status])

  const topic = form.room === 'other' ? t.contactPage.other : pick(rooms?.find((room) => room.slug === form.room)?.name)
  const composed = t.contactPage.inquiryMessage(form.name.trim(), form.phone.trim(), topic, form.message.trim())

  const update = (field: keyof Form) => (event: { target: { value: string } }) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const next: Errors = {}
    if (!form.name.trim()) next.name = t.contactPage.required
    if (!form.phone.trim()) next.phone = t.contactPage.required
    else if (!PHONE.test(form.phone.trim())) next.phone = t.contactPage.invalidPhone
    if (!form.message.trim()) next.message = t.contactPage.required
    setErrors(next)
    if (Object.keys(next).length) {
      document.getElementById(`inquiry-${Object.keys(next)[0]}`)?.focus()
      return
    }
    if (!hasBackend) {
      setStatus('handoff')
      return
    }
    setStatus('sending')
    try {
      await submitInquiry({ name: form.name.trim(), phone: form.phone.trim(), room: form.room || undefined, message: form.message.trim(), lang })
      setStatus('sent')
    } catch {
      setStatus('failed')
    }
  }

  if (status === 'sent') {
    return (
      <div ref={answerRef} role="status" className="py-10 text-center">
        <CheckCircle2 size={40} className="mx-auto text-[#2f7a4f]" />
        <h3 className="mt-5 h-title text-2xl">{t.contactPage.sentTitle}</h3>
        <p className="lead mt-3">{t.contactPage.sentLead}</p>
      </div>
    )
  }

  if (status === 'handoff') {
    return (
      <div ref={answerRef} role="status">
        <h3 className="h-title text-2xl">{t.contactPage.handoffTitle}</h3>
        <p className="mt-2 text-sm text-ink-muted">{t.contactPage.handoffLead}</p>
        <pre className="mt-6 whitespace-pre-wrap bg-mist p-5 font-sans text-sm leading-6 text-ink-soft">{composed}</pre>
        <div className="mt-6 max-sm:[&_.grid]:grid-cols-1">
          <ContactActions message={composed} channels={['whatsapp', 'telegram', 'email']} />
        </div>
        <button type="button" onClick={() => setStatus('idle')} className="link-arrow mt-6">
          <Pencil size={14} /> {t.contactPage.edit}
        </button>
      </div>
    )
  }

  const field = (key: keyof Form) => ({
    id: `inquiry-${key}`,
    value: form[key],
    onChange: update(key),
    'aria-invalid': Boolean(errors[key]),
    'aria-describedby': errors[key] ? `inquiry-${key}-error` : undefined,
  })
  const error = (key: keyof Form) =>
    errors[key] && (
      <p id={`inquiry-${key}-error`} className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-accent">
        <CircleAlert size={16} className="shrink-0" /> {errors[key]}
      </p>
    )

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="inquiry-name" className="field-label">
            {t.contactPage.name}
          </label>
          <input {...field('name')} type="text" autoComplete="name" className="field" />
          {error('name')}
        </div>
        <div>
          <label htmlFor="inquiry-phone" className="field-label">
            {t.contactPage.phone}
          </label>
          <input {...field('phone')} type="tel" autoComplete="tel" inputMode="tel" placeholder="09…" className="field" />
          {error('phone')}
        </div>
      </div>
      <div>
        <label htmlFor="inquiry-room" className="field-label">
          {t.contactPage.room}
        </label>
        <select {...field('room')} className="field field-select">
          <option value="">{t.contactPage.roomPlaceholder}</option>
          {rooms?.map((room) => (
            <option key={room.slug} value={room.slug}>
              {pick(room.name)}
            </option>
          ))}
          <option value="other">{t.contactPage.other}</option>
        </select>
      </div>
      <div>
        <label htmlFor="inquiry-message" className="field-label">
          {t.contactPage.message}
        </label>
        <textarea {...field('message')} rows={5} placeholder={t.contactPage.messagePlaceholder} className="field resize-y" />
        {error('message')}
      </div>
      {status === 'failed' && (
        <p role="alert" className="rounded-ui bg-brand-soft px-4 py-3 text-sm text-accent">
          {t.contactPage.sendFailed}
        </p>
      )}
      <button type="submit" disabled={status === 'sending'} className="btn btn-primary w-full sm:w-auto">
        <Send size={16} /> {status === 'sending' ? t.contactPage.sending : t.contactPage.submit}
      </button>
    </form>
  )
}

export function Contact() {
  const { t, pick } = useLanguage()
  usePageMeta(t.meta.contact, t.contactPage.lead)

  return (
    <>
      <PageHeader title={t.contactPage.title} lead={t.contactPage.lead} aside={<OpenSign />} />

      <section className="container-site">
        <h2 className="sr-only">{t.nav.contact}</h2>
        <ContactActions variant="board" />
      </section>

      <section className="container-site grid gap-12 py-14 lg:grid-cols-[minmax(0,7.4fr)_minmax(0,5.6fr)] lg:gap-14 lg:py-[70px]">
        {/* The order paper on its clipboard. */}
        <div className="clipboard">
          <span aria-hidden="true" className="clipboard-clip" />
          <div className="order-paper">
            <h2 className="text-[1.75rem] font-extrabold leading-tight sm:text-4xl">{t.contactPage.formTitle}</h2>
            <p className="mt-2 leading-relaxed text-ink-muted">{t.contactPage.formLead}</p>
            <div className="mt-7">
              <InquiryForm />
            </div>
          </div>
        </div>

        <div className="map-frame">
          <iframe title={t.contactPage.visitTitle} src={mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="map min-h-72 w-full flex-1 border-0 bg-mist-deep sm:min-h-96 flat:!min-h-56" />
          <div className="map-board">
            <div>
              <h2 className="text-xl font-extrabold leading-tight sm:text-2xl">{t.contactPage.visitTitle}</h2>
              <p className="mt-1.5 flex items-center gap-2 text-white/90">
                <MapPin size={18} className="shrink-0" /> {pick(site.address)}
              </p>
            </div>
            <a href={mapLink} target="_blank" rel="noreferrer" className="btn btn-light shrink-0">
              {t.contactPage.openMap}
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
