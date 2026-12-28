import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ImagePlus } from 'lucide-react'
import type { VideoKind } from '../data/types'
import { useLanguage } from '../i18n'
import { addVideo, changeVideo, deleteVideo, getAdminVideo, getPieces, troubleOf, uploadPhoto, type Trouble } from './api'
import { useDraft } from './drafts'
import { firstPicture } from './filmPicture'
import { FilmPicker } from './FilmPicker'
import { DeleteButton, FormTop, SaveBar, showField, type Saving } from './formParts'
import type { Saved } from './listParts'
import { Panel, TwoLanguages, useAdminText, Wrong } from './parts'
import type { Status, StoredFilm, StoredPhoto, StoredVideo } from './types'
import { useLoad } from './useLoad'

type Form = Omit<StoredVideo, 'id' | 'status' | 'updatedAt'>
const KINDS: VideoKind[] = ['workshop', 'showroom', 'delivery']
const EMPTY: Form = { title: { en: '', am: '' }, caption: { en: '', am: '' }, kind: 'workshop', film: null, tiktokUrl: '', poster: null, duration: '', productId: null }
const toForm = ({ title, caption, kind, film, tiktokUrl, poster, duration, productId }: StoredVideo): Form => ({ title, caption, kind, film, tiktokUrl, poster, duration, productId })

export function VideoForm() {
  const { id = 'new' } = useParams()
  const { data: video, problem } = useLoad<StoredVideo | null>(() => (id === 'new' ? Promise.resolve(null) : getAdminVideo(id)))
  if (problem) return problem
  if (video === undefined) return <div className="skeleton h-[60vh] rounded-[6px]" aria-hidden="true" />
  return <Fields id={id} opened={video} />
}

function Fields({ id, opened }: { id: string; opened: StoredVideo | null }) {
  const a = useAdminText()
  const { t, pick } = useLanguage()
  const navigate = useNavigate()
  const { data: pieces } = useLoad(getPieces)
  const { stored: video, form, setForm, note, updatedAt, clientId, startOver, done, meet } = useDraft(`video-${id}`, opened, toForm, EMPTY)
  const [filmBusy, setFilmBusy] = useState(false)
  const [coverBusy, setCoverBusy] = useState(false)
  const [coverTrouble, setCoverTrouble] = useState<Trouble | null>(null)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const [saving, setSaving] = useState<Saving>(null)
  const status: Status = video?.status ?? 'draft'
  const set = (change: Partial<Form>) => {
    setForm((now) => ({ ...now, ...change }))
    setTrouble(null)
  }
  const fail = (what: Trouble) => {
    setTrouble(what)
    showField({ name: 'video-title-en', link: 'video-tiktok', source: 'video-film' }[what as string])
  }

  const cover = async (load: () => Promise<StoredPhoto | null>) => {
    setCoverBusy(true)
    setCoverTrouble(null)
    try {
      const poster = await load()
      if (poster) set({ poster })
    } catch (error) {
      setCoverTrouble(troubleOf(error))
    }
    setCoverBusy(false)
  }
  /** A new film brings its own cover: a picture out of the film. The shop can choose another one. */
  const changeFilm = async (film: StoredFilm | null, file?: File) => {
    set(film ? { film } : { film: null, duration: '' })
    if (!file) return
    await cover(async () => {
      const { picture, duration } = await firstPicture(file)
      set({ duration })
      return picture && uploadPhoto(picture)
    })
  }

  const save = async (next: Status) => {
    if (!form.title.en.trim() && !form.title.am.trim()) return fail('name')
    if (next === 'published' && !form.film && !form.tiktokUrl.trim()) return fail('source')
    setSaving(next)
    setTrouble(null)
    const { film, poster, tiktokUrl, ...rest } = form
    const input = { ...rest, tiktokUrl: tiktokUrl.trim(), filmId: film?.id ?? null, posterId: poster?.id ?? null, status: next }
    try {
      if (video) await changeVideo(video.id, { ...input, updatedAt })
      else await addVideo({ ...input, clientId })
      done()
      navigate('/admin/videos', { state: { note: next === 'published' ? 'savedPublished' : 'savedDraft', to: '/videos' } satisfies Saved })
    } catch (error) {
      const what = troubleOf(error)
      const newer = what === 'changed' && video ? await getAdminVideo(video.id).catch(() => null) : null
      if (newer) meet(newer)
      fail(what)
      setSaving(null)
    }
    return undefined
  }
  const remove = async () => {
    if (!video) return
    setSaving('delete')
    try {
      await deleteVideo(video.id)
      done()
      navigate('/admin/videos', { state: { note: 'deleted' } satisfies Saved })
    } catch (error) {
      setTrouble(troubleOf(error))
      setSaving(null)
    }
  }

  return (
    <div>
      <FormTop
        to="/admin/videos"
        back={a.backVideos}
        title={video ? pick(video.title) : a.newVideo}
        status={video?.status}
        note={note}
        onStartOver={() => {
          startOver()
          setTrouble(null)
        }}
      />
      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Panel title={a.film} lead={a.filmLead}>
          <div className="mt-4 grid gap-6">
            <div>
              <FilmPicker id="video-film" film={form.film} onChange={(film, file) => void changeFilm(film, file)} onBusy={setFilmBusy} />
              <Wrong>{trouble === 'source' && a.trouble.source}</Wrong>
            </div>
            <div>
              <label htmlFor="video-tiktok" className="mb-2 block font-semibold">
                {a.tiktok}
              </label>
              <input id="video-tiktok" type="url" inputMode="url" value={form.tiktokUrl} onChange={(event) => set({ tiktokUrl: event.target.value })} placeholder="https://www.tiktok.com/…" aria-invalid={trouble === 'link'} className="field" />
              {trouble === 'link' ? <Wrong>{a.trouble.link}</Wrong> : <p className="mt-2 text-sm leading-relaxed text-ink-muted">{a.tiktokHint}</p>}
            </div>
            <div>
              <p className="mb-2 font-semibold">{a.cover}</p>
              {form.poster && <img src={form.poster.srcSm ?? form.poster.src} alt="" className="mb-3 max-h-56 rounded-[4px]" />}
              <input
                id="video-cover"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={coverBusy}
                className="peer sr-only"
                aria-label={a.chooseCover}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void cover(() => uploadPhoto(file))
                  event.target.value = ''
                }}
              />
              <label htmlFor="video-cover" className={`btn btn-outline btn-sm ${coverBusy ? 'pointer-events-none opacity-70' : 'cursor-pointer'} peer-focus-visible:ring-2 peer-focus-visible:ring-accent`}>
                <ImagePlus size={18} /> <span role="status">{coverBusy ? a.saving : a.chooseCover}</span>
              </label>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{a.coverHint}</p>
              <Wrong>{coverTrouble && a.trouble[coverTrouble]}</Wrong>
            </div>
          </div>
        </Panel>

        <div className="grid min-w-0 gap-4 sm:gap-5">
          <Panel>
            <div className="grid gap-6">
              <TwoLanguages id="video-title" label={a.name} hint={a.nameHint} max={120} value={form.title} onChange={(title) => set({ title })} wrong={trouble === 'name' ? a.trouble.name : undefined} />
              <TwoLanguages id="video-caption" label={a.summary} value={form.caption} onChange={(caption) => set({ caption })} />
              <div>
                <label htmlFor="video-kind" className="mb-2 block font-semibold">
                  {a.kind}
                </label>
                <select id="video-kind" value={form.kind} onChange={(event) => set({ kind: event.target.value as VideoKind })} className="field">
                  {KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {t.videos.kinds[kind]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="video-piece" className="mb-2 block font-semibold">
                  {a.videoPiece}
                </label>
                <select id="video-piece" value={form.productId ?? ''} onChange={(event) => set({ productId: Number(event.target.value) || null })} aria-describedby="video-piece-hint" className="field">
                  <option value="">{a.noPiece}</option>
                  {pieces?.map((piece) => (
                    <option key={piece.id} value={piece.id}>
                      {pick(piece.name)}
                    </option>
                  ))}
                </select>
                <p id="video-piece-hint" className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {a.videoPieceHint}
                </p>
              </div>
            </div>
          </Panel>
          {video && <DeleteButton label={a.deleteVideo} question={a.deleteVideoSure} busy={Boolean(saving)} onDelete={() => void remove()} />}
        </div>
      </div>
      <SaveBar status={status} saving={saving} waiting={filmBusy || coverBusy} trouble={trouble} shown={['name', 'link', 'source']} onSave={(next) => void save(next)} />
    </div>
  )
}
