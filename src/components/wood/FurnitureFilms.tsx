import { useEffect, useRef, useState } from 'react'
import type { Player } from './films/player'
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

/** Short 3D films of furniture that opens. Fills its positioned parent. The 3D code is large, so it is downloaded separately. */
export function FurnitureFilms({ index, playing, label, onReady, onFail }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [player, setPlayer] = useState<Player | null>(null)
  const report = useRef({ onReady, onFail })
  report.current = { onReady, onFail }

  useEffect(() => {
    let gone = false
    let made: Player | undefined
    import('./films/player')
      .then(({ createPlayer }) => (gone || !stageRef.current ? undefined : createPlayer(stageRef.current, prefersReducedMotion(), () => !gone && report.current.onFail())))
      .then((ready) => {
        if (!ready) return
        if (gone) return ready.stop()
        made = ready
        setPlayer(ready)
        report.current.onReady()
      })
      .catch(() => {
        if (!gone) report.current.onFail()
      })
    return () => {
      gone = true
      made?.stop()
    }
  }, [])

  useEffect(() => {
    if (playing) player?.play(index)
    else player?.pause()
  }, [player, index, playing])

  return <div ref={stageRef} role="img" aria-label={label} className="absolute inset-0" />
}
