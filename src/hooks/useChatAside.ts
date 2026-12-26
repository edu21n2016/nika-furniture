import { useEffect, useRef } from 'react'

/** The parts now on screen that ask the chat button to step aside. */
const onScreen = new Set<Element>()

/** For a part with its own contact details: the floating chat button steps aside while it is on screen. */
export function useChatAside<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const part = ref.current
    if (!part) return undefined
    const show = (visible: boolean) => {
      if (visible) onScreen.add(part)
      else onScreen.delete(part)
      document.documentElement.classList.toggle('chat-aside', onScreen.size > 0)
    }
    const observer = new IntersectionObserver((entries) => show(entries[entries.length - 1].isIntersecting), { threshold: 0.15 })
    observer.observe(part)
    return () => {
      observer.disconnect()
      show(false)
    }
  }, [])
  return ref
}
