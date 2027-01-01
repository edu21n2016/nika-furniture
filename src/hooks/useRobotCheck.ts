import { useCallback, useEffect, useRef, useState } from 'react'
import { slowLine } from '../lib/line'

/** The public key of Cloudflare Turnstile, from TURNSTILE_KEY in wrangler.jsonc. Empty: there is no check. */
const KEY = import.meta.env.VITE_TURNSTILE_KEY as string | undefined
/** How long a pressed "send" waits for the check, and how long while the visitor has to tick a box. */
const PATIENCE = 6000
const PATIENCE_BOX = 45_000

type Turnstile = { render: (place: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void }
declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

let loading: Promise<Turnstile | undefined> | undefined
const load = () =>
  (loading ??= new Promise((done) => {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onload = () => done(window.turnstile)
    script.onerror = () => {
      script.remove()
      loading = undefined // tried again the next time
      done(undefined)
    }
    document.head.append(script)
  }))

/**
 * Tells robots from people on the order form. Most visitors see nothing; some have to tick a box, which appears in `place`.
 * `prepare` starts it at the first touch of the form, so other visitors download nothing. `answer` never fails:
 * without an answer the order goes out anyway, and the server treats it with more care (worker/spam.ts).
 */
export function useRobotCheck() {
  const place = useRef<HTMLDivElement>(null)
  const widget = useRef('')
  const token = useRef('')
  const box = useRef(false)
  const failed = useRef(false)
  const [boxShown, setBoxShown] = useState(false)
  const alive = useRef(true)

  const showBox = (shown: boolean) => {
    box.current = shown
    setBoxShown(shown)
  }
  const prepare = useCallback(async () => {
    // The form leaves the page while an answer is shown, and takes the old check with it.
    const isThere = () => Boolean(widget.current && place.current?.hasChildNodes())
    if (!KEY || isThere() || slowLine()) return
    failed.current = false
    const turnstile = await load()
    if (!turnstile) failed.current = true
    if (!turnstile || !alive.current || isThere() || !place.current) return
    if (widget.current) turnstile.remove(widget.current)
    widget.current = turnstile.render(place.current, {
      sitekey: KEY,
      theme: 'light',
      // The wide box needs 300 px; the smallest phones have less.
      size: place.current.clientWidth < 300 ? 'compact' : 'flexible',
      appearance: 'interaction-only',
      callback: (answer: string) => {
        token.current = answer
        showBox(false)
      },
      'expired-callback': () => (token.current = ''),
      'error-callback': () => (failed.current = true), // the order goes out without it
      'before-interactive-callback': () => showBox(true),
      'after-interactive-callback': () => showBox(false),
    })
  }, [])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      if (widget.current) window.turnstile?.remove(widget.current)
      widget.current = ''
      token.current = ''
    }
  }, [])

  const answer = useCallback(async () => {
    if (!KEY || slowLine()) return ''
    void prepare()
    const began = Date.now()
    while (!token.current && !failed.current && Date.now() - began < (box.current ? PATIENCE_BOX : PATIENCE)) await new Promise((next) => setTimeout(next, 150))
    const found = token.current
    // Each answer is good for one order.
    token.current = ''
    return found
  }, [prepare])

  return { place, boxShown, prepare, answer }
}
