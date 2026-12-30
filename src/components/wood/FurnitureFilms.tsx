import { useEffect, useRef, useState } from 'react'
import { slowLine, whenCalm } from '../../lib/line'
import type { Player } from './films/player'
import { FILMS } from './films/timing'
import { prefersReducedMotion } from './shared'

type Props = {
  /** Which film to play. Each change starts that film from its beginning. */
  index: number
  playing: boolean
  label: string
  onReady: () => void
  /** No 3D on this device, or the download failed. */
  onFail: () => void
}

/** Slow lines, weak phones and visitors who want no movement keep the pictures. */
const picturesOnly = () => prefersReducedMotion() || slowLine() || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 2

/** The last picture of each film, in the same place as the film itself. The one for `block` is also in index.html. */
function Pictures({ index, hidden }: { index: number; hidden: boolean }) {
  // A picture that is still on its way does not replace the one before it, so the place is never empty.
  const loaded = useRef(new Set<number>())
  const [shown, setShown] = useState(index)
  useEffect(() => {
    if (loaded.current.has(index)) setShown(index)
  }, [index])
  return FILMS.map(({ id }, place) =>
    (place === index && !hidden) || place === shown || loaded.current.has(place) ? (
      <img
        key={id}
        src={`/media/hero/${id}.webp`}
        srcSet={`/media/hero/${id}-sm.webp 600w, /media/hero/${id}.webp 1000w`}
        sizes="(min-width: 1024px) 60vw, 300px"
        alt=""
        width={1000}
        height={847}
        fetchPriority={place === 0 ? 'high' : undefined}
        onLoad={() => {
          loaded.current.add(place)
          if (place === index) setShown(place)
        }}
        className={`film-still ${!hidden && place === shown ? '' : 'opacity-0'}`}
      />
    ) : null,
  )
}

/**
 * Short 3D films of furniture that opens. Fills its positioned parent. A picture of each piece shows at once;
 * the 3D code is large, so it comes after everything else on the page.
 */
export function FurnitureFilms({ index, playing, label, onReady, onFail }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [player, setPlayer] = useState<Player | null>(null)
  /** The film is really on the screen; its first image can take a weak phone a moment. */
  const [started, setStarted] = useState(false)
  const report = useRef({ onReady, onFail })
  report.current = { onReady, onFail }

  useEffect(() => {
    if (picturesOnly()) return undefined
    let gone = false
    let made: Player | undefined
    // The picture comes back.
    const broken = () => {
      if (gone) return
      setPlayer(null)
      setStarted(false)
      report.current.onFail()
    }
    const cancel = whenCalm(() => {
      import('./films/player')
        .then(({ createPlayer }) => (gone || !stageRef.current ? undefined : createPlayer(stageRef.current, false, broken)))
        .then((ready) => {
          if (!ready) return
          if (gone) return ready.stop()
          made = ready
          setPlayer(ready)
          report.current.onReady()
        })
        .catch(broken)
    })
    return () => {
      gone = true
      cancel()
      made?.stop()
    }
  }, [])

  useEffect(() => {
    if (playing) player?.play(index)
    else player?.pause()
    if (!player || !playing) return undefined
    const frame = requestAnimationFrame(() => setStarted(true))
    return () => cancelAnimationFrame(frame)
  }, [player, index, playing])

  return (
    <div ref={stageRef} role="img" aria-label={label} className="absolute inset-0">
      <Pictures index={index} hidden={started} />
    </div>
  )
}
