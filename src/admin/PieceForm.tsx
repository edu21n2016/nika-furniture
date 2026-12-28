import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Film, Trash2 } from 'lucide-react'
import { getRooms } from '../data/api'
import type { ProductTag } from '../data/types'
import { useApi } from '../hooks/useApi'
import { useLanguage } from '../i18n'
import { addPiece, changePiece, deletePiece, getPiece, troubleOf, uploadFilm, type Trouble } from './api'
import { keepDraft, readDraft } from './drafts'
import { LogInAgain } from './LogInAgain'
import { Panel, StatusMark, Tick, TwoLanguages, useAdminText, Wrong } from './parts'
import { PhotoPicker, type Uploading } from './PhotoPicker'
import type { Saved } from './PieceList'
import type { Piece, PieceInput, Status, StoredFilm, StoredPhoto } from './types'
import { useLoad } from './useLoad'

export type Form = Omit<PieceInput, 'photoIds' | 'filmId' | 'status' | 'priceBirr' | 'offerPercent'> & { price: string; offer: string; photos: StoredPhoto[]; film: StoredFilm | null }

const both = () => ({ en: '', am: '' })
const EMPTY: Form = { room: '', name: both(), summary: both(), description: both(), material: both(), dimensions: both(), finish: both(), otherNames: '', price: '', offer: '', tag: null, featured: false, madeToOrder: true, photos: [], film: null }
const toForm = ({ priceBirr, offerPercent, room, name, summary, description, material, dimensions, finish, otherNames, tag, featured, madeToOrder, photos, film }: Piece): Form => ({
  room, name, summary, description, material, dimensions, finish, otherNames, tag, featured, madeToOrder, photos, film,
  price: priceBirr ? String(priceBirr) : '',
  offer: offerPercent ? String(offerPercent) : '',
})

const digits = (text: string) => text.replace(/\D/g, '').replace(/^0+/, '')

export function PieceForm() {
  const { id = 'new' } = useParams()
  const { data: piece, problem } = useLoad<Piece | null>(() => (id === 'new' ? Promise.resolve(null) : getPiece(Number(id) || 0)))
  if (problem) return problem
  if (piece === undefined) return <div className="skeleton h-[60vh] rounded-[6px]" aria-hidden="true" />
  return <Fields id={id} piece={piece} />
}

function Fields({ id, piece: opened }: { id: string; piece: Piece | null }) {
  const a = useAdminText()
  const { pick } = useLanguage()
  const navigate = useNavigate()
  const { data: rooms } = useApi(getRooms)
  /** The piece as the server has it. Newer than `opened` when somebody else changed it meanwhile. */
  const [piece, setPiece] = useState(opened)
  const start = piece ? toForm(piece) : EMPTY
  const [kept] = useState(() => readDraft(id))
  const [draft] = useState(() => ({ at: kept?.at ?? Date.now(), clientId: kept?.clientId ?? crypto.randomUUID() }))
  const [form, setForm] = useState<Form>(() => kept?.form ?? start)
  const updatedAt = piece?.updatedAt ?? ''
  const [note, setNote] = useState<'restored' | 'changed' | null>(kept && (kept.updatedAt === updatedAt ? 'restored' : 'changed'))
  const [uploading, setUploading] = useState<Uploading>(null)
  const [filmPart, setFilmPart] = useState<number | null>(null)
  const [photoTrouble, setPhotoTrouble] = useState<Trouble | null>(null)
  const [filmTrouble, setFilmTrouble] = useState<Trouble | null>(null)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const [saving, setSaving] = useState<Status | 'delete' | null>(null)
  const [sure, setSure] = useState(false)
  const status: Status = piece?.status ?? 'draft'

  // Not on the first showing: a piece that was only looked at has nothing to keep.
  const first = useRef(form)
  useEffect(() => {
    if (form !== first.current) keepDraft(id, { form, updatedAt, ...draft })
  }, [form, id, updatedAt, draft])

  const set = <K extends keyof Form>(field: K, value: Form[K]) => {
    setForm((now) => ({ ...now, [field]: value }))
    setTrouble(null)
  }
  const startOver = () => {
    first.current = start
    setForm(start)
    keepDraft(id, null)
    setNote(null)
    setTrouble(null)
  }

  const fail = (what: Trouble) => {
    setTrouble(what)
    const place = { name: 'piece-name-en', room: 'piece-room', photos: 'piece-photos', price: 'piece-price', offer: 'piece-offer' }[what as string]
    const element = place ? document.getElementById(place) : null
    element?.focus({ preventScroll: true })
    element?.scrollIntoView({ block: 'center' })
  }

  const save = async (next: Status) => {
    const { photos, film, price, offer, ...texts } = form
    const percent = offer ? Number(offer) : null
    if (!form.name.en.trim() && !form.name.am.trim()) return fail('name')
    if (!form.room) return fail('room')
    if (next === 'published' && !photos.length) return fail('photos')
    if (percent !== null && (percent < 1 || percent > 90)) return fail('offer')
    setSaving(next)
    setTrouble(null)
    try {
      const input = { ...texts, priceBirr: price ? Number(price) : null, offerPercent: percent, photoIds: photos.map((photo) => photo.id), filmId: film?.id ?? null, status: next }
      const saved = piece ? await changePiece(piece.id, { ...input, updatedAt }) : await addPiece({ ...input, clientId: draft.clientId })
      keepDraft(id, null)
      navigate('/admin/furniture', { state: { note: next === 'published' ? 'savedPublished' : 'savedDraft', slug: saved.slug } satisfies Saved })
    } catch (error) {
      const what = troubleOf(error)
      const newer = what === 'changed' && piece ? await getPiece(piece.id).catch(() => null) : null
      if (newer) {
        // Shown once. Saving again is then a choice.
        setPiece(newer)
        setNote('changed')
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      fail(what)
      setSaving(null)
    }
    return undefined
  }
  const remove = async () => {
    if (!piece) return
    setSaving('delete')
    try {
      await deletePiece(piece.id)
      keepDraft(id, null)
      navigate('/admin/furniture', { state: { note: 'deleted' } satisfies Saved })
    } catch (error) {
      setTrouble(troubleOf(error))
      setSaving(null)
    }
  }
  const addFilm = async (file?: File) => {
    if (!file) return
    setFilmTrouble(null)
    setFilmPart(0)
    try {
      const film = await uploadFilm(file, setFilmPart)
      setForm((now) => ({ ...now, film }))
    } catch (error) {
      setFilmTrouble(troubleOf(error))
    }
    setFilmPart(null)
  }

  const price = Number(form.price)
  const offer = Number(form.offer)
  const visitorPrice = price && offer >= 1 && offer <= 90 ? Math.round(price * (1 - offer / 100)) : price
  const waiting = Boolean(uploading) || filmPart !== null
  const text = (field: 'name' | 'summary' | 'description' | 'material' | 'dimensions' | 'finish') => ({ id: `piece-${field}`, value: form[field], onChange: (value: Form[typeof field]) => set(field, value) })

  return (
    <div>
      <Link to="/admin/furniture" className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-[15px] font-semibold text-ink-soft hover:text-accent">
        <ArrowLeft size={18} /> {a.back}
      </Link>
      <div className="mb-5 mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
        <h1 className="h-display text-2xl sm:text-4xl">{piece ? pick(piece.name) || a.editPiece : a.newPiece}</h1>
        {piece && <StatusMark status={status} />}
      </div>
      {note && (
        <p role="status" className="mb-5 flex flex-wrap items-center gap-x-4 rounded-[6px] border-l-4 border-brand bg-card px-4 py-1.5 font-medium">
          <span className="py-2">{note === 'changed' ? a.changedNote : a.restored}</span>
          <button type="button" onClick={startOver} className="min-h-11 font-semibold text-accent underline underline-offset-4">
            {note === 'changed' ? a.takeNew : a.startOver}
          </button>
        </p>
      )}

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="grid gap-4 sm:gap-5">
          <PhotoPicker
            photos={form.photos}
            onChange={(change) => {
              setForm((now) => ({ ...now, photos: change(now.photos) }))
              setTrouble(null)
            }}
            uploading={uploading}
            setUploading={setUploading}
            trouble={photoTrouble ?? (trouble === 'photos' ? trouble : null)}
            setTrouble={setPhotoTrouble}
          />
        </div>

        <div className="grid min-w-0 gap-4 sm:gap-5">
          <Panel>
            <div className="grid gap-6">
              <TwoLanguages {...text('name')} label={a.name} hint={a.nameHint} max={120} wrong={trouble === 'name' ? a.trouble.name : undefined} />
              <div>
                <label htmlFor="piece-room" className="mb-2 block font-semibold">
                  {a.room}
                </label>
                <select id="piece-room" value={form.room} onChange={(event) => set('room', event.target.value)} aria-invalid={trouble === 'room'} className="field">
                  <option value="" disabled>
                    {a.chooseRoom}
                  </option>
                  {rooms?.map((room) => (
                    <option key={room.slug} value={room.slug}>
                      {pick(room.name)}
                    </option>
                  ))}
                </select>
                <Wrong>{trouble === 'room' && a.trouble.room}</Wrong>
              </div>
              <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-3">
                <div>
                  <label htmlFor="piece-price" className="mb-2 block font-semibold">
                    {a.price}
                  </label>
                  <input id="piece-price" type="text" inputMode="numeric" value={form.price && price.toLocaleString('en-US')} onChange={(event) => set('price', digits(event.target.value).slice(0, 8))} aria-invalid={trouble === 'price'} className="field tabular-nums" />
                </div>
                <div>
                  <label htmlFor="piece-offer" className="mb-2 block font-semibold">
                    {a.offer}
                  </label>
                  <input id="piece-offer" type="text" inputMode="numeric" value={form.offer} onChange={(event) => set('offer', digits(event.target.value).slice(0, 2))} aria-invalid={trouble === 'offer'} className="field tabular-nums" />
                </div>
                <p className="col-span-2 -mt-1 text-sm text-ink-muted">{price ? a.after(visitorPrice.toLocaleString('en-US')) : a.priceHint}</p>
                <div className="col-span-2 -mt-3 empty:hidden">
                  <Wrong>{(trouble === 'price' || trouble === 'offer') && a.trouble[trouble]}</Wrong>
                </div>
              </div>
            </div>
          </Panel>

          <Panel title={a.words}>
            <div className="mt-4 grid gap-6">
              <TwoLanguages {...text('summary')} label={a.summary} />
              <TwoLanguages {...text('description')} label={a.description} long max={3000} />
            </div>
          </Panel>

          <Panel title={a.facts} lead={a.factsHint}>
            <div className="mt-4 grid gap-6">
              <TwoLanguages {...text('material')} label={a.material} />
              <TwoLanguages
                {...text('dimensions')}
                label={a.dimensions}
                hint={a.sizeHint}
                // The numbers are the same in both languages, so the other one is filled in.
                onLeave={() => {
                  const { en, am } = form.dimensions
                  if (en.trim() && !am.trim() && !/[a-z]{3}/i.test(en)) set('dimensions', { en, am: en.replace(/cm/gi, 'ሴ.ሜ') })
                }}
              />
              <TwoLanguages {...text('finish')} label={a.finish} />
            </div>
          </Panel>

          <Panel title={a.more}>
            <div className="mt-3 grid gap-5">
              <div>
                <Tick label={a.madeToOrder} checked={form.madeToOrder} onChange={(value) => set('madeToOrder', value)} />
                <Tick label={a.featured} checked={form.featured} onChange={(value) => set('featured', value)} />
              </div>
              <div>
                <label htmlFor="piece-tag" className="mb-2 block font-semibold">
                  {a.tag}
                </label>
                <select id="piece-tag" value={form.tag ?? ''} onChange={(event) => set('tag', (event.target.value || null) as ProductTag | null)} className="field">
                  <option value="">{a.tags.none}</option>
                  <option value="new">{a.tags.new}</option>
                  <option value="limited">{a.tags.limited}</option>
                </select>
              </div>
              <div>
                <label htmlFor="piece-other" className="mb-2 block font-semibold">
                  {a.otherNames}
                </label>
                <input id="piece-other" type="text" maxLength={300} value={form.otherNames} onChange={(event) => set('otherNames', event.target.value)} aria-describedby="piece-other-hint" className="field" />
                <p id="piece-other-hint" className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {a.otherNamesHint}
                </p>
              </div>
              <div>
                <p className="mb-1 font-semibold">{a.film}</p>
                <p className="mb-3 text-sm text-ink-muted">{a.filmLead}</p>
                {form.film ? (
                  <div className="flex flex-wrap items-end gap-3">
                    <video src={form.film.src} controls playsInline preload="metadata" className="max-h-56 rounded-[4px] bg-black" />
                    <button type="button" onClick={() => set('film', null)} className="btn btn-outline btn-sm">
                      <Trash2 size={16} /> {a.remove}
                    </button>
                  </div>
                ) : (
                  <>
                    <input id="piece-film" type="file" accept="video/mp4" disabled={filmPart !== null} className="peer sr-only" aria-label={a.addFilm} onChange={(event) => {
                      void addFilm(event.target.files?.[0])
                      event.target.value = ''
                    }} />
                    <label htmlFor="piece-film" className={`btn btn-outline ${filmPart !== null ? 'pointer-events-none opacity-70' : 'cursor-pointer'} peer-focus-visible:ring-2 peer-focus-visible:ring-accent`}>
                      <Film size={18} /> <span role="status">{filmPart === null ? a.addFilm : a.filmUploading(Math.round(filmPart * 100))}</span>
                    </label>
                  </>
                )}
                <Wrong>{filmTrouble && a.trouble[filmTrouble]}</Wrong>
              </div>
            </div>
          </Panel>

          {piece && (
            <div className="px-1 py-2">
              {sure ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="w-full font-semibold sm:w-auto">{a.deleteSure}</p>
                  <button type="button" disabled={Boolean(saving)} onClick={() => void remove()} className="btn btn-primary btn-sm">
                    {a.deleteYes}
                  </button>
                  <button type="button" autoFocus onClick={() => setSure(false)} className="btn btn-outline btn-sm">
                    {a.cancel}
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setSure(true)} className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent underline-offset-4 hover:underline">
                  <Trash2 size={18} /> {a.delete}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {trouble === 'out' && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-night/70 p-4">
          <LogInAgain />
        </div>
      )}
      <div className="save-bar">
        <Wrong>{trouble && !['name', 'room', 'photos', 'price', 'offer', 'out'].includes(trouble) && a.trouble[trouble]}</Wrong>
        <button type="button" disabled={waiting || Boolean(saving)} onClick={() => void save('draft')} className="btn btn-outline">
          {saving === 'draft' ? a.saving : status === 'published' ? a.hideSave : a.saveDraft}
        </button>
        <button type="button" disabled={waiting || Boolean(saving)} onClick={() => void save('published')} title={waiting ? a.waitUpload : undefined} className="btn btn-primary">
          {saving === 'published' ? a.saving : status === 'published' ? a.save : a.publish}
        </button>
      </div>
      <span className="sr-only" role="status">
        {waiting && a.waitUpload}
      </span>
    </div>
  )
}
