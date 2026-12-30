import { useRef } from 'react'
import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2 } from 'lucide-react'
import { MOST_PHOTOS, uploadPhoto, troubleOf, type Trouble } from './api'
import { Panel, useAdminText, Wrong } from './parts'
import type { StoredPhoto } from './types'

export type Uploading = { done: number; all: number } | null

type Props = {
  photos: StoredPhoto[]
  /** Takes a function, because photos arrive one by one while others are moved or removed. */
  onChange: (change: (photos: StoredPhoto[]) => StoredPhoto[]) => void
  uploading: Uploading
  setUploading: (state: Uploading) => void
  trouble: Trouble | null
  setTrouble: (trouble: Trouble | null) => void
}

/** The photos of a piece. Each is stored as soon as it is chosen, so nothing is lost when the phone closes the page. */
export function PhotoPicker({ photos, onChange, uploading, setUploading, trouble, setTrouble }: Props) {
  const a = useAdminText()
  const inputRef = useRef<HTMLInputElement>(null)

  const add = async (chosen: File[]) => {
    if (!chosen.length) return
    const files = chosen.slice(0, MOST_PHOTOS - photos.length)
    setTrouble(files.length < chosen.length ? 'many' : null)
    // One after the other: this is kinder to a slow line and an old phone.
    for (const [index, file] of files.entries()) {
      setUploading({ done: index + 1, all: files.length })
      try {
        const photo = await uploadPhoto(file)
        onChange((now) => [...now, photo])
      } catch (error) {
        const what = troubleOf(error)
        setTrouble(what)
        // A bad file is skipped. Without internet, login or room the next ones would fail too.
        if (what !== 'file' && what !== 'large') break
      }
    }
    setUploading(null)
  }
  const move = (from: number, to: number) =>
    onChange((now) => {
      const next = [...now]
      next.splice(to, 0, ...next.splice(from, 1))
      return next
    })
  const tool = 'grid h-11 flex-1 place-items-center text-ink-soft transition-colors hover:bg-mist hover:text-accent disabled:opacity-25'

  return (
    <Panel title={a.photos} lead={a.photosLead}>
      <input
        ref={inputRef}
        id="piece-photos"
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="peer sr-only"
        aria-label={a.addPhotos}
        disabled={Boolean(uploading)}
        onChange={(event) => {
          void add([...(event.target.files ?? [])])
          event.target.value = ''
        }}
      />
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
        {photos.map((photo, index) => (
          <li key={photo.id} className="overflow-hidden rounded-[4px] border border-ink/15 bg-card">
            <div className="media-frame relative aspect-[4/3]">
              <img src={photo.srcSm ?? photo.src} alt={a.photoNumber(index + 1)} className="!object-contain" />
              {index === 0 && <span className="absolute left-2 top-2 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">{a.cover}</span>}
              <button type="button" onClick={() => onChange((now) => now.filter(({ id }) => id !== photo.id))} aria-label={`${a.remove}: ${a.photoNumber(index + 1)}`} title={a.remove} className="absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-full bg-night/70 text-white transition-colors hover:bg-brand">
                <Trash2 size={18} />
              </button>
            </div>
            {photos.length > 1 && (
              <div className="flex divide-x divide-ink/10">
                <button type="button" disabled={!index} onClick={() => move(index, index - 1)} aria-label={`${a.earlier}: ${a.photoNumber(index + 1)}`} title={a.earlier} className={tool}>
                  <ArrowLeft size={18} />
                </button>
                <button type="button" disabled={!index} onClick={() => move(index, 0)} aria-label={`${a.makeCover}: ${a.photoNumber(index + 1)}`} title={a.makeCover} className={tool}>
                  <Star size={18} />
                </button>
                <button type="button" disabled={index === photos.length - 1} onClick={() => move(index, index + 1)} aria-label={`${a.later}: ${a.photoNumber(index + 1)}`} title={a.later} className={tool}>
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </li>
        ))}
        <li className={photos.length % 2 === 0 ? 'col-span-2 sm:col-span-1 lg:col-span-2' : ''}>
          <label htmlFor="piece-photos" className={`flex h-full min-h-32 flex-col items-center justify-center gap-2 rounded-[4px] border-2 border-dashed border-ink/25 px-3 text-center font-semibold transition-colors ${uploading ? 'text-ink-muted' : 'cursor-pointer hover:border-accent hover:text-accent'}`}>
            <ImagePlus size={28} aria-hidden="true" className="text-accent" />
            <span role="status">{uploading ? a.uploading(uploading.done, uploading.all) : a.addPhotos}</span>
          </label>
        </li>
      </ul>
      <Wrong>{trouble && a.trouble[trouble]}</Wrong>
    </Panel>
  )
}
