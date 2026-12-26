import { useEffect, useRef } from 'react'

/**
 * Fades an element in the first time it scrolls into view. The element is visible by default and
 * only the short animation touches its opacity, so it can never stay hidden if something goes wrong.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      element.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], {
        duration: 500,
        easing: 'cubic-bezier(.2, .7, .2, 1)',
      })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return ref
}
