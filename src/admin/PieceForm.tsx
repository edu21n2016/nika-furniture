import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import type { ProductTag } from '../data/types'
import { Copy, Eye, Plus } from 'lucide-react'
import { useLanguage } from '../i18n'
import { addPiece, changePiece, deletePiece, getPiece, getRoomLines, troubleOf, type Trouble } from './api'
import { useDraft } from './drafts'
import { FilmPicker } from './FilmPicker'
import { DeleteButton, FormTop, SaveBar, showField, type Saving } from './formParts'
import type { Saved } from './listParts'
import { Panel, Tick, TwoLanguages, useAdminText, Wrong } from './parts'
import { PhotoPicker, type Uploading } from './PhotoPicker'
import { PiecePreview } from './PiecePreview'
import type { Piece, PieceInput, Status, StoredFilm, StoredPhoto } from './types'
import { useLoad } from './useLoad'

type Form = Omit<PieceInput, 'photoIds' | 'filmId' | 'status' | 'priceBirr' | 'offerPercent'> & { price: string; offer: string; photos: StoredPhoto[]; film: StoredFilm | null }

const both = () => ({ en: '', am: '' })
const EMPTY: Form = { room: '', name: both(), summary: both(), description: both(), material: both(), dimensions: both(), finish: both(), delivery: both(), guarantee: both(), otherNames: '', price: '', priceFrom: false, offer: '', tag: null, featured: false, madeToOrder: true, photos: [], film: null }
const toForm = ({ priceBirr, offerPercent, room, name, summary, description, material, dimensions, finish, delivery, guarantee, otherNames, priceFrom, tag, featured, madeToOrder, photos, film }: Piece): Form => ({
  room, name, summary, description, material, dimensions, finish, delivery, guarantee, otherNames, priceFrom, tag, featured, madeToOrder, photos, film,
  price: priceBirr ? String(priceBirr) : '',
  offer: offerPercent ? String(offerPercent) : '',
})

const digits = (text: string) => text.replace(/\D/g, '').replace(/^0+/, '')

/** Kept with the page's address: the piece that is being copied, and whether the preview is open, so the phone's Back button closes it. */
type PageState = { copy?: { id: number; form: Form }; preview?: boolean } | null

export function PieceForm() {
  const copy = (useLocation().state as PageState)?.copy
  const { id = 'new' } = useParams()
  const { data: piece, problem } = useLoad<Piece | null>(() => (id === 'new' ? Promise.resolve(null) : getPiece(Number(id) || 0)))
  if (problem) return problem
  if (piece === undefined) return <div className="skeleton h-[60vh] rounded-[6px]" aria-hidden="true" />
  return <Fields key={copy?.id} id={copy ? `copy-${copy.id}` : id} opened={piece} empty={copy?.form ?? EMPTY} />
}

function Fields({ id, opened, empty }: { id: string; opened: Piece | null; empty: Form }) {
  const a = useAdminText()
  const { pick } = useLanguage()
  const navigate = useNavigate()
  const state = useLocation().state as PageState
  const { data: rooms } = useLoad(getRoomLines)
  const { stored: piece, form, setForm, note, updatedAt, clientId, startOver, done, meet } = useDraft(`piece-${id}`, opened, toForm, empty)
  const [uploading, setUploading] = useState<Uploading>(null)
  const [filmBusy, setFilmBusy] = useState(false)
  const [photoTrouble, setPhotoTrouble] = useState<Trouble | null>(null)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const [saving, setSaving] = useState<Saving>(null)
  const status: Status = piece?.status ?? 'draft'

  const set = <K extends keyof Form>(field: K, value: Form[K]) => {
    setForm((now) => ({ ...now, [field]: value }))
    setTrouble(null)
  }
  const fail = (what: Trouble) => {
    setTrouble(what)
    showField({ name: 'piece-name-en', room: 'piece-room', photos: 'piece-photos', price: 'piece-price', offer: 'piece-offer' }[what as string])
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
      const saved = piece ? await changePiece(piece.id, { ...input, updatedAt }) : await addPiece({ ...input, clientId })
      done()
      navigate('/admin/furniture', { state: { note: next === 'published' ? 'savedPublished' : 'savedDraft', to: `/showroom/${saved.slug}` } satisfies Saved })
    } catch (error) {
      const what = troubleOf(error)
      const newer = what === 'changed' && piece ? await getPiece(piece.id).catch(() => null) : null
      if (newer) meet(newer)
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
      done()
      navigate('/admin/furniture', { state: { note: 'deleted' } satisfies Saved })
    } catch (error) {
      setTrouble(troubleOf(error))
      setSaving(null)
    }
  }
  const price = Number(form.price)
  const offer = Number(form.offer)
  const visitorPrice = price && offer >= 1 && offer <= 90 ? Math.round(price * (1 - offer / 100)) : price
  const canPreview = form.photos.length > 0 && Boolean(form.name.en.trim() || form.name.am.trim())
  const waiting = Boolean(uploading) || filmBusy
  const text = (field: 'name' | 'summary' | 'description' | 'material' | 'dimensions' | 'finish' | 'delivery' | 'guarantee') => ({ id: `piece-${field}`, value: form[field], onChange: (value: Form[typeof field]) => set(field, value) })

  return (
    <div>
      <FormTop
        to="/admin/furniture"
        back={a.back}
        title={piece ? pick(piece.name) : a.newPiece}
        status={piece?.status}
        note={note}
        onStartOver={() => {
          startOver()
          setTrouble(null)
        }}
      />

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
          <div>
            <button type="button" disabled={!canPreview} onClick={() => navigate('.', { state: { ...state, preview: true } satisfies PageState })} className="btn btn-outline w-full">
              <Eye size={18} /> {a.preview}
            </button>
            {!canPreview && <p className="mt-2 px-1 text-sm text-ink-muted">{a.previewHint}</p>}
          </div>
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
                {/* What was typed here waits on this phone meanwhile. */}
                <Link to="/admin/furniture/categories/new" className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-accent underline-offset-4 hover:underline">
                  <Plus size={17} aria-hidden="true" /> {a.addCategory}
                </Link>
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
                <p className="col-span-2 -mt-1 text-sm text-ink-muted">{price ? a[form.priceFrom ? 'afterFrom' : 'after'](visitorPrice.toLocaleString('en-US')) : a.priceHint}</p>
                {price > 0 && (
                  <div className="col-span-2 -mt-2">
                    <Tick label={a.priceFrom} checked={form.priceFrom} onChange={(value) => set('priceFrom', value)} />
                  </div>
                )}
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
              <TwoLanguages {...text('dimensions')} label={a.dimensions} hint={a.sizeHint} />
              <TwoLanguages {...text('finish')} label={a.finish} />
              <TwoLanguages {...text('delivery')} label={a.delivery} hint={a.deliveryHint} />
              <TwoLanguages {...text('guarantee')} label={a.guarantee} hint={a.guaranteeHint} />
            </div>
          </Panel>

          <Panel title={a.more}>
            <div className="mt-3 grid gap-5">
              <div>
                <Tick label={a.madeToOrder} checked={form.madeToOrder} onChange={(value) => set('madeToOrder', value)} />
                <Tick label={a.featured} checked={form.featured} onChange={(value) => set('featured', value)} />
                {piece?.featured && !form.featured && <p className="mb-2 text-sm leading-relaxed text-ink-muted">{a.leaveHome}</p>}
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
                <FilmPicker id="piece-film" film={form.film} onChange={(film) => set('film', film)} onBusy={setFilmBusy} />
              </div>
            </div>
          </Panel>

          {piece && (
            <p className="-mb-3 px-1">
              <button
                type="button"
                onClick={() => {
                  navigate('/admin/furniture/new', { state: { copy: { id: piece.id, form: { ...form, featured: false, photos: [], film: null } } } satisfies PageState })
                }}
                className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:text-accent hover:underline"
              >
                <Copy size={18} /> {a.copyPiece}
              </button>
              <span className="block text-sm text-ink-muted">{a.copyHint}</span>
            </p>
          )}
          {piece && <DeleteButton label={a.delete} question={a.deleteSure} busy={Boolean(saving)} onDelete={() => void remove()} />}
        </div>
      </div>
      {state?.preview && canPreview && (
        <PiecePreview
          product={{
            ...form,
            slug: piece?.slug ?? 'preview',
            tag: form.tag ?? undefined,
            priceBirr: price || undefined,
            offer: offer >= 1 && offer <= 90 ? { percent: offer } : undefined,
            video: form.film ? { src: form.film.src } : undefined,
          }}
          room={rooms?.find((entry) => entry.slug === form.room)}
          onClose={() => navigate(-1)}
        />
      )}
      <SaveBar status={status} saving={saving} waiting={waiting} trouble={trouble} shown={['name', 'room', 'photos', 'price', 'offer']} onSave={(next) => void save(next)} />
    </div>
  )
}
