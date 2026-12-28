import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { Localized } from '../data/types'
import { useLanguage } from '../i18n'
import { getHome, saveHomeRoom, saveHomeSlide, troubleOf, type Trouble } from './api'
import { useDraft } from './drafts'
import { FormTop, OneSaveBar, showField } from './formParts'
import type { Saved } from './listParts'
import { Panel, TwoLanguages, useAdminText } from './parts'
import { SinglePhoto } from './SinglePhoto'
import type { HomeRoom, HomeSlide, StoredPhoto } from './types'
import { useLoad } from './useLoad'

/** Changes the photo and the words of one room, or of one photo of the slideshow. */
export function HomePhotoForm({ kind }: { kind: 'room' | 'slide' }) {
  const a = useAdminText()
  const { id } = useParams()
  const { data: home, problem } = useLoad(getHome)
  if (problem) return problem
  if (!home) return <div className="skeleton h-[60vh] rounded-[6px]" aria-hidden="true" />
  const room = kind === 'room' ? home.rooms.find((entry) => String(entry.id) === id) : undefined
  const slide = kind === 'slide' ? home.slides.find((entry) => entry.id === id) : undefined
  if (!room && !slide) return <p className="lead">{a.trouble.gone}</p>
  return <Fields room={room} slide={slide} />
}

type Form = { title: Localized; line: Localized; photo: StoredPhoto; top: StoredPhoto | null }
type Stored = Form & { updatedAt: string }
const toForm = ({ updatedAt: _, ...form }: Stored): Form => form

const roomForm = (room: HomeRoom): Stored => ({ title: room.name, line: room.tagline, photo: room.cover, top: room.top, updatedAt: JSON.stringify(room) })
const slideForm = (slide: HomeSlide): Stored => ({ title: slide.title, line: slide.lead, photo: slide.photo, top: null, updatedAt: JSON.stringify(slide) })

function Fields({ room, slide }: { room?: HomeRoom; slide?: HomeSlide }) {
  const a = useAdminText()
  const { pick } = useLanguage()
  const navigate = useNavigate()
  const start = room ? roomForm(room) : slideForm(slide!)
  const { form, setForm, note, updatedAt, startOver, done, meet } = useDraft<Stored, Form>(room ? `room-${room.id}` : `slide-${slide!.id}`, start, toForm, toForm(start))
  const { title, line, photo, top } = form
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
    if (what === 'name') showField('home-title-en')
  }
  const save = async () => {
    if (!title.en.trim() && !title.am.trim()) return fail('name')
    setSaving(true)
    setTrouble(null)
    try {
      if (room) await saveHomeRoom(room.id, { name: title, tagline: line, coverId: photo.id, topId: top?.id ?? null, seen: updatedAt })
      if (slide) await saveHomeSlide(slide.id, { title, lead: line, photoId: photo.id, seen: updatedAt })
      done()
      navigate('/admin/home', { state: { note: 'savedPublished', to: '/' } satisfies Saved })
    } catch (error) {
      const what = troubleOf(error)
      const now = what === 'changed' ? await getHome().catch(() => null) : null
      const newRoom = now?.rooms.find((entry) => entry.id === room?.id)
      const newSlide = now?.slides.find((entry) => entry.id === slide?.id)
      if (newRoom) meet(roomForm(newRoom))
      if (newSlide) meet(slideForm(newSlide))
      fail(what)
      setSaving(false)
    }
    return undefined
  }

  return (
    <div>
      <FormTop to="/admin/home" back={a.backHome} title={pick((room?.name ?? slide?.title)!)} note={note} onStartOver={startOver} />
      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Panel>
          <div className="grid gap-8">
            <SinglePhoto id="home-photo" label={room ? a.roomPhoto : a.photo} hint={a.widePhoto} photo={photo} onChange={(next) => set({ photo: next })} onBusy={onBusy} />
            {room && <SinglePhoto id="home-top" label={a.roomTop} hint={a.roomTopHint} photo={top} onRemove={() => set({ top: null })} onChange={(next) => set({ top: next })} onBusy={onBusy} />}
          </div>
        </Panel>
        <Panel>
          <div className="grid gap-6">
            <TwoLanguages id="home-title" label={room ? a.name : a.slideTitle} max={room ? 60 : 80} value={title} onChange={(next) => set({ title: next })} wrong={trouble === 'name' ? a.trouble.name : undefined} />
            <TwoLanguages id="home-line" label={a.summary} max={160} value={line} onChange={(next) => set({ line: next })} />
          </div>
        </Panel>
      </div>
      <OneSaveBar saving={saving} waiting={uploads > 0} trouble={trouble === 'name' ? null : trouble} onSave={() => void save()} />
    </div>
  )
}
