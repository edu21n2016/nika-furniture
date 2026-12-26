import { useEffect, useRef } from 'react'

/** For a part with its own contact buttons: the floating chat button steps aside while it is on screen. */
export function useChatAside<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    if (!ref.current) return undefined
    const { classList } = document.documentElement
    const observer = new IntersectionObserver((entries) => classList.toggle('chat-aside', entries[entries.length - 1].isIntersecting), { threshold: 0.15 })
    observer.observe(ref.current)
    return () => {
      observer.disconnect()
      classList.remove('chat-aside')
    }
  }, [])
  return ref
}
