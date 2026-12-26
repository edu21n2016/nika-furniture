export type Move = { element: Element; frames: Keyframe[]; delay?: number; time: number; easing?: string }

/**
 * Plays movements once, when `trigger` comes into view. Until then each element waits at its first frame;
 * afterwards nothing is left on it. Does nothing for visitors who asked for less motion. Returns the clean-up.
 */
export function playInView(trigger: Element, moves: Move[], threshold = 0.25) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => undefined
  const running = moves.map(({ element, frames, delay = 0, time, easing = 'cubic-bezier(.3, 0, .2, 1)' }) => {
    const move = element.animate(frames, { delay, duration: time, easing, fill: 'backwards' })
    move.pause()
    return move
  })
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      running.forEach((move) => move.play())
    },
    { threshold },
  )
  observer.observe(trigger)
  return () => {
    observer.disconnect()
    running.forEach((move) => move.cancel())
  }
}
