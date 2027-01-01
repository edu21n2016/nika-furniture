import { useEffect, useRef, useState, type FormEvent, type Ref } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, CircleAlert, CloudOff, ImagePlus, MapPin, Pencil, Phone, Send, X } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { Img } from '../components/Img'
import { OpenSign } from '../components/OpenSign'
import { OrderSketches } from '../components/OrderSketches'
import { PageHeader } from '../components/SectionHeading'
import { ShopMap } from '../components/ShopMap'
import { getProduct, getRooms, hasBackend } from '../data/api'
import { forgetOrders, onOrderNews, sendOrder, waitingOrders } from '../data/outbox'
import { useApi } from '../hooks/useApi'
import { useRobotCheck } from '../hooks/useRobotCheck'
import { usePageMeta } from '../hooks/usePageMeta'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'
import { addressLine, mapLink, telLink } from '../lib/contact'
import { isPhone } from '../lib/phone'
import { shrinkPhoto } from '../lib/shrinkPhoto'
import { prepareHelper, wakeForOrders } from '../lib/wakeForOrders'

type Size = 'length' | 'width' | 'height'
const SIZES: Size[] = ['length', 'width', 'height']
type Form = { name: string; phone: string; room: string; item: string; message: string } & Record<Size, string>
type Errors = Partial<Record<keyof Form, string>>
const EMPTY: Form = { name: '', phone: '', room: '', item: '', message: '', length: '', width: '', height: '' }

/** What was filled in so far, kept until the message goes out or the tab is closed. */
const DRAFT_KEY = 'anika-order'
const readDraft = (): Partial<Form> => {
  try {
    return JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) ?? '{}')
  } catch {
    return {}
  }
}
const saveDraft = (form: Form | null) => {
  try {
    if (form) window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form))
    else window.sessionStorage.removeItem(DRAFT_KEY)
  } catch {
    // Storage can be blocked; the form still works.
  }
}

/** Digits with one dot at most; a comma counts as a dot. */
const measure = (text: string) => text.replace(/,/g, '.').replace(/[^\d.]/g, '').replace(/^(\d*\.?\d*).*$/, '$1')

/** The shop's rubber stamp, pressed on the paper when the message goes out. */
const Stamp = () => (
  <span aria-hidden="true" className="order-stamp">
    {useSite().name}
  </span>
)

const PaperTitle = ({ title, lead, titleRef }: { title: string; lead: string; titleRef?: Ref<HTMLHeadingElement> }) => (
  <>
    <h2 ref={titleRef} tabIndex={titleRef ? -1 : undefined} className="text-[1.75rem] font-extrabold leading-tight outline-none focus-visible:ring-0 sm:text-4xl">
      {title}
    </h2>
    <p className="mt-2 leading-relaxed text-ink-muted">{lead}</p>
  </>
)

/** One photo or drawing for the shop, clipped on the paper. It is made small here, before it is sent. */
function PhotoField({ photo, onChange }: { photo?: Blob; onChange: (photo?: Blob) => void }) {
  const { t } = useLanguage()
  const [state, setState] = useState<'ready' | 'working' | 'failed'>('ready')
  const [preview, setPreview] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!photo) return undefined
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  const choose = async (file?: File) => {
    if (!file) return
    setState('working')
    try {
      const [small] = await shrinkPhoto(file, [1600])
      onChange(small.blob)
      setState('ready')
    } catch {
      setState('failed')
    }
  }

  return (
    <div>
      <p id="photo-label" className="field-label">
        {t.contactPage.photo}
      </p>
      {/* The real input stays in place for keyboards and screen readers; the button-like label is what people see. */}
      <input
        ref={inputRef}
        id="inquiry-photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="peer sr-only"
        aria-labelledby="photo-label"
        aria-describedby={state === 'failed' ? 'photo-error' : undefined}
        onChange={(event) => {
          void choose(event.target.files?.[0])
          // The same photo can be chosen again after it was removed.
          event.target.value = ''
        }}
      />
      {photo && preview ? (
        <div className="flex items-center gap-4 border border-ink/15 bg-white p-2.5 pr-1">
          <img src={preview} alt={t.contactPage.photoReady} className="h-20 w-24 shrink-0 object-cover" />
          <p className="min-w-0 flex-1 font-semibold leading-snug">{t.contactPage.photoReady}</p>
          <button
            type="button"
            onClick={() => {
              onChange(undefined)
              inputRef.current?.focus()
            }}
            aria-label={t.contactPage.removePhoto}
            title={t.contactPage.removePhoto}
            className="btn-icon text-ink-soft hover:text-accent"
          >
            <X size={20} />
          </button>
        </div>
      ) : (
        <label htmlFor="inquiry-photo" className="photo-slot">
          <ImagePlus size={22} aria-hidden="true" className="shrink-0 text-accent" />
          {state === 'working' ? t.contactPage.photoWorking : t.contactPage.addPhoto}
        </label>
      )}
      {state === 'failed' && (
        <p id="photo-error" role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-accent">
          <CircleAlert size={16} className="shrink-0" /> {t.contactPage.photoFailed}
        </p>
      )}
    </div>
  )
}

/**
 * The order paper. `/contact?room=custom#order` opens it with a drawing already chosen,
 * `/contact?piece=<slug>#order` with a piece from the showroom clipped on.
 */
function InquiryForm() {
  const { t, pick, lang } = useLanguage()
  const site = useSite()
  const [params, setParams] = useSearchParams()
  const pieceSlug = params.get('piece') ?? ''
  const { data: rooms } = useApi(getRooms)
  const { data: piece, loading: pieceLoading } = useApi(() => (pieceSlug ? getProduct(pieceSlug) : Promise.resolve(null)), [pieceSlug])
  const [form, setForm] = useState<Form>(() => {
    const draft = { ...EMPTY, ...readDraft() }
    return { ...draft, room: params.get('room') ?? draft.room }
  })
  const [errors, setErrors] = useState<Errors>({})
  const [photo, setPhoto] = useState<Blob>()
  const trapRef = useRef<HTMLInputElement>(null)
  const robotCheck = useRobotCheck()
  // idle → sending → sent | waiting: no internet, it goes out later | (no backend, or it could not be sent) handoff: choose an app → opened
  const [status, setStatus] = useState<'idle' | 'handoff' | 'opened' | 'sending' | 'sent' | 'waiting'>('idle')
  const [failed, setFailed] = useState(false)

  useEffect(() => saveDraft(['opened', 'sent', 'waiting'].includes(status) ? null : form), [form, status])

  // An order from before may still wait for the internet.
  useEffect(() => {
    if (!hasBackend) return undefined
    void prepareHelper()
    void waitingOrders().then((orders) => orders.length && setStatus((current) => (current === 'idle' ? 'waiting' : current)))
    return onOrderNews((news) => setStatus((current) => (current !== 'waiting' ? current : news === 'sent' ? 'sent' : 'idle')))
  }, [])
  const startAgain = () => {
    setForm({ ...EMPTY, name: form.name, phone: form.phone })
    setPhoto(undefined)
    editing.current = true
    setStatus('idle')
  }

  // The answer is shorter than the form: bring it into view, and take the keyboard along both ways.
  const answerRef = useRef<HTMLHeadingElement>(null)
  const editing = useRef(false)
  useEffect(() => {
    if (status === 'handoff' || status === 'sent' || status === 'waiting') {
      answerRef.current?.focus({ preventScroll: true })
      document.getElementById('order')?.scrollIntoView({ block: 'start' })
    } else if (status === 'idle' && editing.current) document.getElementById('inquiry-name')?.focus()
    editing.current = false
  }, [status])

  const room = rooms?.find((entry) => entry.slug === form.room)
  // A piece from the showroom already says what they need.
  const item = piece ? '' : form.item.trim()
  const kind = pick(room?.name)
  const topic = piece ? `${pick(piece.name)} (${site.url}/showroom/${piece.slug})` : item && kind ? `${item} (${kind})` : item || kind
  const size = SIZES.filter((key) => Number(form[key])).map((key) => `${t.contactPage.size[key]} ${Number(form[key])}`).join(' × ')
  const text = { name: form.name.trim(), phone: form.phone.trim(), topic, size, message: form.message.trim() }
  const composed = t.contactPage.inquiryMessage(text)

  const change = (field: keyof Form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    // A drawing or a message also answers "what do you need?".
    const answered = field === 'room' || field === 'message' ? 'item' : field
    if (errors[answered]) setErrors((current) => ({ ...current, [answered]: undefined }))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const next: Errors = {}
    if (!text.name) next.name = t.contactPage.required
    if (!text.phone) next.phone = t.contactPage.required
    else if (!isPhone(text.phone)) next.phone = t.contactPage.invalidPhone
    if (!text.message && !topic && !photo) next.item = t.contactPage.required
    setErrors(next)
    if (Object.keys(next).length) {
      document.getElementById(`inquiry-${Object.keys(next)[0]}`)?.focus()
      return
    }
    if (!hasBackend) {
      setStatus('handoff')
      return
    }
    setFailed(false)
    setStatus('sending')
    const result = await sendOrder({ name: text.name, phone: text.phone, room: piece ? undefined : room?.slug, productSlug: piece?.slug, item: item || undefined, size: size && `${size} ${t.contactPage.cm}`, message: text.message, photo, lang, leave_empty: trapRef.current?.value }, () => void wakeForOrders(), robotCheck.answer)
    setFailed(result === 'failed')
    setStatus(result === 'failed' ? 'handoff' : result)
  }

  if (status === 'sent') {
    return (
      <div className="py-6 text-center">
        <CheckCircle2 size={40} className="mx-auto mb-5 text-[#2f7a4f]" />
        <PaperTitle titleRef={answerRef} title={t.contactPage.sentTitle} lead={t.contactPage.sentLead} />
        <div className="mt-7">
          <Stamp />
        </div>
      </div>
    )
  }

  if (status === 'waiting') {
    return (
      <div className="py-6 text-center">
        <CloudOff size={40} className="mx-auto mb-5 text-ink-soft" />
        <PaperTitle titleRef={answerRef} title={t.contactPage.waitingTitle} lead={t.contactPage.waitingLead} />
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <a href={telLink(site)} className="btn btn-primary">
            <Phone size={18} /> {t.contact.call}
          </a>
          <button
            type="button"
            onClick={() => {
              void forgetOrders()
              startAgain()
            }}
            className="btn btn-outline"
          >
            {t.contactPage.doNotSend}
          </button>
        </div>
      </div>
    )
  }

  if (status === 'handoff' || status === 'opened') {
    return (
      <div>
        <PaperTitle titleRef={answerRef} title={failed ? t.contactPage.failedTitle : t.contactPage.handoffTitle} lead={failed ? t.contactPage.failedLead : t.contactPage.handoffLead} />
        {photo && <p className="mt-3 font-semibold">{t.contactPage.photoInChat}</p>}
        <div className="mt-6 [&_.btn]:h-14 [&_.btn]:text-base sm:[&_.btn]:flex-1 max-sm:[&_.grid]:grid-cols-1">
          <ContactActions message={composed} channels={failed ? ['call', 'whatsapp', 'telegram'] : ['whatsapp', 'telegram', 'email']} onOpen={() => setStatus('opened')} />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">{t.contactPage.pasteHint}</p>
        <pre className="mt-6 whitespace-pre-wrap bg-mist p-5 font-sans text-[15px] leading-7 text-ink-soft [overflow-wrap:anywhere]">{composed}</pre>
        <button
          type="button"
          onClick={() => {
            editing.current = true
            setStatus('idle')
          }}
          className="link-arrow mt-3 min-h-11"
        >
          <Pencil size={14} /> {t.contactPage.edit}
        </button>
        <div role="status">
          {status === 'opened' && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-5 px-2 pb-2">
              <p className="max-w-xs font-semibold leading-snug">{t.contactPage.opened}</p>
              <Stamp />
            </div>
          )}
        </div>
      </div>
    )
  }

  const field = (key: keyof Form) => ({
    id: `inquiry-${key}`,
    value: form[key],
    onChange: (event: { target: { value: string } }) => change(key, event.target.value),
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
    <form onSubmit={submit} onFocus={hasBackend ? () => void robotCheck.prepare() : undefined} noValidate className="space-y-5">
      <div className="pb-2">
        <PaperTitle title={t.contactPage.formTitle} lead={t.contactPage.formLead} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="inquiry-name" className="field-label">
            {t.contactPage.name}
          </label>
          <input {...field('name')} type="text" autoComplete="name" maxLength={80} className="field" />
          {error('name')}
        </div>
        <div>
          <label htmlFor="inquiry-phone" className="field-label">
            {t.contactPage.phone}
          </label>
          <input {...field('phone')} type="tel" maxLength={30} autoComplete="tel" inputMode="tel" placeholder="09…" className="field" />
          {error('phone')}
        </div>
      </div>
      {piece ? (
        <div className="flex items-center gap-4 border border-ink/15 bg-white p-2.5 pr-1">
          <Img photo={piece.photos[0]} alt="" sizes="96px" className="h-20 w-24 shrink-0 object-cover" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-ink-muted">{t.contactPage.anotherSize}</p>
            <p className="mt-0.5 text-lg font-extrabold leading-tight">{pick(piece.name)}</p>
          </div>
          <button type="button" onClick={() => setParams({}, { replace: true, preventScrollReset: true })} aria-label={t.contactPage.removePiece} title={t.contactPage.removePiece} className="btn-icon text-ink-soft hover:text-accent">
            <X size={20} />
          </button>
        </div>
      ) : (
        rooms && !(pieceSlug && pieceLoading) && <OrderSketches rooms={rooms} legend={t.contactPage.room} hint={t.contactPage.roomHint} value={form.room} onChange={(slug) => change('room', slug)} />
      )}
      {!piece && !(pieceSlug && pieceLoading) && (
        <div>
          <label htmlFor="inquiry-item" className="field-label">
            {t.contactPage.item}
          </label>
          <input {...field('item')} type="text" maxLength={120} placeholder={t.contactPage.itemPlaceholder} className="field" />
          {error('item')}
        </div>
      )}
      {(piece || room || item) && (
        <fieldset className="animate-fade-up">
          <legend className="field-label">{t.contactPage.sizeTitle}</legend>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {SIZES.map((key) => (
              <label key={key} className="block">
                <input type="text" inputMode="decimal" maxLength={5} value={form[key]} onChange={(event) => change(key, measure(event.target.value))} className="field text-center text-lg font-bold tabular-nums" />
                <span className="mt-1.5 block text-center text-sm text-ink-muted">{t.contactPage.size[key]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label htmlFor="inquiry-message" className="field-label">
          {t.contactPage.message}
        </label>
        <textarea {...field('message')} rows={5} maxLength={2000} placeholder={t.contactPage.messagePlaceholder} className="field resize-y" />
      </div>
      {hasBackend && <PhotoField photo={photo} onChange={(next) => {
        setPhoto(next)
        setErrors((current) => ({ ...current, item: undefined }))
      }} />}
      {/* A trap for robots, hidden from people. */}
      <input ref={trapRef} type="text" name="leave_empty" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-px w-px" />
      {/* Empty for most people. Some are asked to tick a box here. */}
      {hasBackend && (
        <div className={robotCheck.boxShown ? '' : '!mt-0'}>
          <p role="status" className={robotCheck.boxShown ? 'mb-2 font-semibold' : ''}>{robotCheck.boxShown && t.contactPage.tickBox}</p>
          <div ref={robotCheck.place} />
        </div>
      )}
      <button type="submit" disabled={status === 'sending'} className="btn btn-primary w-full sm:w-auto">
        <Send size={16} /> {status === 'sending' ? t.contactPage.sending : hasBackend ? t.contactPage.submit : t.contactPage.prepare}
      </button>
    </form>
  )
}

export function Contact() {
  const { t, pick, lang } = useLanguage()
  const site = useSite()
  usePageMeta(t.meta.contact, t.contactPage.lead)

  return (
    <>
      <PageHeader title={t.contactPage.title} lead={t.contactPage.lead} aside={<div className="max-md:hidden flat:hidden"><OpenSign /></div>} />

      <section className="container-site">
        <h2 className="sr-only">{t.nav.contact}</h2>
        <ContactActions variant="board" />
        {/* Small screens: the ways to reach the shop come first, then the door sign. */}
        <div className="mt-6 md:hidden flat:!block">
          <OpenSign />
        </div>
      </section>

      <section className="container-site grid gap-12 py-14 lg:grid-cols-[minmax(0,7.4fr)_minmax(0,5.6fr)] lg:gap-14 lg:py-[70px]">
        {/* The order paper on its clipboard. */}
        <div id="order" className="clipboard scroll-mt-[104px]">
          <span aria-hidden="true" className="clipboard-clip" />
          <div className="order-paper">
            <InquiryForm />
          </div>
        </div>

        {/* The map stays plain, so the order paper is the only wooden thing here. */}
        <div className="flex flex-col">
          <ShopMap className="arch-sm min-h-80 flex-1 sm:min-h-96 flat:!min-h-56" />
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:max-xl:flex-col lg:max-xl:items-start">
            <div>
              <h2 className="text-2xl font-extrabold leading-tight">{t.contactPage.visitTitle}</h2>
              <p className="mt-1.5 flex items-center gap-2 text-ink-soft">
                <MapPin size={18} className="shrink-0 text-accent" /> {addressLine(site, lang)}
              </p>
            </div>
            <a href={mapLink(site)} target="_blank" rel="noreferrer" className="btn btn-outline shrink-0 max-sm:w-full">
              {t.contactPage.openMap}
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
