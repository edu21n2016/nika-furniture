import { useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { troubleOf, uploadPhoto, type Trouble } from './api'
import { useAdminText, Wrong } from './parts'
import type { StoredPhoto } from './types'

/** A place for one photo: a new photo takes the place of the old one. */
export function SinglePhoto({ id, label, hint, photo, onChange, onRemove, onBusy, tall = false, wrong }: { id: string; label: string; hint?: string; photo: StoredPhoto | null; onChange: (photo: StoredPhoto) => void; /** For a place that may stay empty. */ onRemove?: () => void; onBusy: (busy: boolean) => void; /** Shown upright, as visitors see it. */ tall?: boolean; wrong?: string }) {
  const a = useAdminText()
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const add = async (file?: File) => {
    if (!file) return
    setTrouble(null)
    setBusy(true)
    onBusy(true)
    try {
      onChange(await uploadPhoto(file))
    } catch (error) {
      setTrouble(troubleOf(error))
    }
    setBusy(false)
    onBusy(false)
  }
  return (
    <div>
      <p className="mb-2 font-semibold">{label}</p>
      {photo && (
        <span className={`media-frame mb-3 block w-full ${tall ? 'aspect-[4/5] max-w-60' : 'aspect-[4/3] max-w-md'}`}>
          <img src={photo.srcSm ?? photo.src} alt="" />
        </span>
      )}
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={busy}
        className="peer sr-only"
        aria-label={`${photo ? a.changePhoto : a.addPhoto}: ${label}`}
        onChange={(event) => {
          void add(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <label htmlFor={id} className={`btn btn-outline ${busy ? 'pointer-events-none opacity-70' : 'cursor-pointer'} peer-focus-visible:ring-2 peer-focus-visible:ring-accent`}>
        <ImagePlus size={18} /> <span role="status">{busy ? a.saving : photo ? a.changePhoto : a.addPhoto}</span>
      </label>
      {photo && onRemove && !busy && (
        <button type="button" onClick={onRemove} aria-label={`${a.remove}: ${label}`} className="ml-3 inline-flex min-h-11 items-center gap-2 px-2 font-semibold text-accent underline-offset-4 hover:underline">
          <Trash2 size={18} /> {a.remove}
        </button>
      )}
      {hint && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{hint}</p>}
      <Wrong>{trouble ? a.trouble[trouble] : wrong}</Wrong>
    </div>
  )
}
