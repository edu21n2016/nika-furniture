import { useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { troubleOf, uploadPhoto, type Trouble } from './api'
import { useAdminText, Wrong } from './parts'
import type { StoredPhoto } from './types'

/** A place for one photo: a new photo takes the place of the old one. */
export function SinglePhoto({ id, label, hint, photo, onChange, onBusy }: { id: string; label: string; hint?: string; photo: StoredPhoto | null; onChange: (photo: StoredPhoto) => void; onBusy: (busy: boolean) => void }) {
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
        <span className="media-frame mb-3 block aspect-[4/3] w-full max-w-md">
          <img src={photo.srcSm ?? photo.src} alt="" />
        </span>
      )}
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={busy}
        className="peer sr-only"
        aria-label={`${a.changePhoto}: ${label}`}
        onChange={(event) => {
          void add(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <label htmlFor={id} className={`btn btn-outline ${busy ? 'pointer-events-none opacity-70' : 'cursor-pointer'} peer-focus-visible:ring-2 peer-focus-visible:ring-accent`}>
        <ImagePlus size={18} /> <span role="status">{busy ? a.saving : a.changePhoto}</span>
      </label>
      {hint && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{hint}</p>}
      <Wrong>{trouble && a.trouble[trouble]}</Wrong>
    </div>
  )
}
