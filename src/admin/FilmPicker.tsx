import { useState } from 'react'
import { Film, Trash2 } from 'lucide-react'
import { troubleOf, uploadFilm, type Trouble } from './api'
import { useAdminText, Wrong } from './parts'
import type { StoredFilm } from './types'

/** One film. It is stored as soon as it is chosen. */
export function FilmPicker({ id, film, onChange, onBusy }: { id: string; film: StoredFilm | null; onChange: (film: StoredFilm | null, file?: File) => void; onBusy: (busy: boolean) => void }) {
  const a = useAdminText()
  const [part, setPart] = useState<number | null>(null)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const add = async (file?: File) => {
    if (!file) return
    setTrouble(null)
    setPart(0)
    onBusy(true)
    try {
      onChange(await uploadFilm(file, setPart), file)
    } catch (error) {
      setTrouble(troubleOf(error))
    }
    setPart(null)
    onBusy(false)
  }
  if (film) {
    return (
      <div className="flex flex-wrap items-end gap-3">
        <video src={film.src} controls playsInline preload="metadata" className="max-h-56 rounded-[4px] bg-black" />
        <button type="button" onClick={() => onChange(null)} className="btn btn-outline btn-sm">
          <Trash2 size={16} /> {a.remove}
        </button>
      </div>
    )
  }
  return (
    <>
      <input
        id={id}
        type="file"
        accept="video/mp4"
        disabled={part !== null}
        className="peer sr-only"
        aria-label={a.addFilm}
        onChange={(event) => {
          void add(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <label htmlFor={id} className={`btn btn-outline ${part !== null ? 'pointer-events-none opacity-70' : 'cursor-pointer'} peer-focus-visible:ring-2 peer-focus-visible:ring-accent`}>
        <Film size={18} /> <span role="status">{part === null ? a.addFilm : a.filmUploading(Math.round(part * 100))}</span>
      </label>
      <Wrong>{trouble && a.trouble[trouble]}</Wrong>
    </>
  )
}
