import { useEffect, useRef, type RefObject } from 'react'

/** Closes a small open list with a press outside it or with Esc; Esc also takes the keyboard back to the button. */
export function useDismiss(open: boolean, close: () => void, wrapRef: RefObject<HTMLElement | null>, buttonRef: RefObject<HTMLElement | null>) {
  const latest = useRef(close)
  latest.current = close
  useEffect(() => {
    if (!open) return undefined
    const onPress = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) latest.current()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      latest.current()
      buttonRef.current?.focus()
    }
    window.addEventListener('pointerdown', onPress)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPress)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, wrapRef, buttonRef])
}
