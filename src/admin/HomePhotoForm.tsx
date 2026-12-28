import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { Localized } from '../data/types'
import { useLanguage } from '../i18n'
import { addRoom, deleteRoom, getHome, getRoom, saveHomeSlide, saveRoom, troubleOf, type Trouble } from './api'
import { useDraft } from './drafts'
import { DeleteButton, FormTop, OneSaveBar, showField } from './formParts'
import type { Saved } from './listParts'
import { Panel, TwoLanguages, useAdminText } from './parts'
import { SinglePhoto } from './SinglePhoto'
import type { HomeRoom, HomeSlide, StoredPhoto } from './types'
import { useLoad } from './useLoad'

const Loading = () => <div className="skeleton h-[60vh] rounded-[6px]" aria-hidden="true" />

/** Changes the photo and the words of one photo of the slideshow. */
export function SlideForm() {
  const a = useAdminText()
  const { id } = useParams()
  const { data: home, problem } = useLoad(getHome)
  if (problem) return problem
  if (!home) return <Loading />
  const slide = home.slides.find((entry) => entry.id === id)
  return slide ? <Fields slide={slide} /> : <p className="lead">{a.trouble.gone}</p>
}

/** A new category of the Showroom, or an old one to change. */
export function RoomForm() {
  const { id = 'new' } = useParams()
  const { data: room, problem } = useLoad<HomeRoom | null>(() => (id === 'new' ? Promise.resolve(null) : getRoom(Number(id) || 0)))
  if (problem) return problem
  return room === undefined ? <Loading /> : <Fields room={room ?? undefined} />
}

type Form = { title: Localized; line: Localized; photo: StoredPhoto | null; top: StoredPhoto | null; tv: StoredPhoto | null }
const EMPTY: Form = { title: { en: '', am: '' }, line: { en: '', am: '' }, photo: null, top: null, tv: null }
type Stored = Form & { updatedAt: string }
const toForm = ({ updatedAt: _, ...form }: Stored): Form => form

const roomForm = (room: HomeRoom): Stored => ({ title: room.name, line: room.tagline, photo: room.cover, top: room.top, tv: room.tv, updatedAt: JSON.stringify(room) })
const slideForm = (slide: HomeSlide): Stored => ({ title: slide.title, line: slide.lead, photo: slide.photo, top: null, tv: null, updatedAt: JSON.stringify(slide) })

function Fields({ room, slide }: { room?: HomeRoom; slide?: HomeSlide }) {
  const a = useAdminText()
  const { pick } = useLanguage()
  const navigate = useNavigate()
  const start = room ? roomForm(room) : slide ? slideForm(slide) : null
  const list = slide ? '/admin/home' : '/admin/furniture/categories'
  const { form, setForm, note, updatedAt, startOver, done, meet } = useDraft<Stored, Form>(slide ? `slide-${slide.id}` : `room-${room?.id ?? 'new'}`, start, toForm, EMPTY)
  const { title, line, photo, top, tv } = form
  const set = (change: Partial<Form>) => {
    setForm((now) => ({ ...now, ...change }))
    setTrouble(null)
  }
  const [uploads, setUploads] = useState(0)
  const [saving, setSaving] = useState(false)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const onBusy = (busy: boolean) => setUploads((count) => count + (busy ? 1 : -1))

  const fail = (what: Trouble) => {
    setTrouble(what)
    if (what === 'name' || what === 'same') showField('home-title-en')
    if (what === 'cover') showField('home-photo')
  }
  const save = async () => {
    if (!title.en.trim() && !title.am.trim()) return fail('name')
    if (!photo) return fail('cover')
    setSaving(true)
    setTrouble(null)
    try {
      const input = { name: title, tagline: line, coverId: photo.id, topId: top?.id ?? null, tvId: tv?.id ?? null }
      if (room) await saveRoom(room.id, { ...input, seen: updatedAt })
      else if (!slide) await addRoom(input)
      if (slide) await saveHomeSlide(slide.id, { title, lead: line, photoId: photo.id, seen: updatedAt })
      done()
      navigate(list, { state: (slide ? { note: 'savedPublished', to: '/' } : { note: 'saved' }) satisfies Saved })
    } catch (error) {
      const what = troubleOf(error)
      const newRoom = what === 'changed' && room ? await getRoom(room.id).catch(() => null) : null
      const newSlide = what === 'changed' && slide ? (await getHome().catch(() => null))?.slides.find((entry) => entry.id === slide.id) : null
      if (newRoom) meet(roomForm(newRoom))
      if (newSlide) meet(slideForm(newSlide))
      fail(what)
      setSaving(false)
    }
    return undefined
  }
  const remove = async () => {
    setSaving(true)
    setTrouble(null)
    try {
      await deleteRoom(room!.id)
      done()
      navigate(list, { state: { note: 'deleted' } satisfies Saved })
    } catch (error) {
      fail(troubleOf(error))
      setSaving(false)
    }
  }

  return (
    <div>
      <FormTop to={list} back={slide ? a.backHome : a.backCategories} title={room || slide ? pick((room?.name ?? slide?.title)!) : a.addCategory} note={note} onStartOver={startOver} />
      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Panel>
          <div className="grid gap-8">
            <SinglePhoto id="home-photo" label={slide ? a.photo : a.roomPhoto} hint={slide ? a.widePhoto : a.tallPhoto} tall={!slide} wrong={trouble === 'cover' ? a.trouble.cover : undefined} photo={photo} onChange={(next) => set({ photo: next })} onBusy={onBusy} />
            {!slide && <SinglePhoto id="home-top" label={a.roomTop} hint={a.roomTopHint} photo={top} onRemove={() => set({ top: null })} onChange={(next) => set({ top: next })} onBusy={onBusy} />}
            {!slide && <SinglePhoto id="home-tv" label={a.roomTv} hint={a.roomTvHint} photo={tv} onRemove={() => set({ tv: null })} onChange={(next) => set({ tv: next })} onBusy={onBusy} />}
          </div>
        </Panel>
        <Panel>
          <div className="grid gap-6">
            <TwoLanguages id="home-title" label={slide ? a.slideTitle : a.name} hint={slide ? undefined : a.categoryName} max={slide ? 80 : 60} value={title} onChange={(next) => set({ title: next })} wrong={trouble === 'name' || trouble === 'same' ? a.trouble[trouble] : undefined} />
            <TwoLanguages id="home-line" label={a.summary} max={160} value={line} onChange={(next) => set({ line: next })} />
          </div>
        </Panel>
      </div>
      {room && <DeleteButton label={a.deleteCategory} question={a.deleteCategorySure} busy={saving} onDelete={() => void remove()} />}
      <OneSaveBar saving={saving} waiting={uploads > 0} trouble={trouble === 'name' || trouble === 'same' || trouble === 'cover' ? null : trouble} onSave={() => void save()} />
    </div>
  )
}
